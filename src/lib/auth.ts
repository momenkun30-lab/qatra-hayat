import type { NextAuthOptions } from 'next-auth';
import { getServerSession } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import { db } from './db';
import { User, type UserDoc } from './models';

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: '/login', error: '/login' },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google' || !user.email) return false;
      const verified = (profile as { email_verified?: boolean } | undefined)?.email_verified;
      if (verified === false) return false;

      await db();
      const email = user.email.toLowerCase();
      const isAdmin = adminEmails().includes(email);
      const existing = await User.findOne({ email });
      if (existing?.banned) return '/login?error=banned';

      if (!existing) {
        await User.create({
          email,
          name: user.name ?? '',
          image: user.image ?? '',
          googleId: account.providerAccountId,
          role: isAdmin ? 'admin' : 'user',
        });
      } else {
        existing.name = user.name ?? existing.name;
        existing.image = user.image ?? existing.image;
        existing.lastLoginAt = new Date();
        if (isAdmin) existing.role = 'admin';
        await existing.save();
      }
      return true;
    },
    async jwt({ token, trigger }) {
      if (token.email && (!token.uid || trigger === 'signIn' || trigger === 'update')) {
        await db();
        const u = await User.findOne({ email: token.email.toLowerCase() }).lean();
        if (u) {
          token.uid = String(u._id);
          token.role = u.role as 'user' | 'admin';
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.uid ?? '';
        session.user.role = token.role ?? 'user';
      }
      return session;
    },
  },
};

/** المستخدم الحالي من قاعدة البيانات (يتجاهل المحظورين). المصدر الموثوق للصلاحيات. */
export async function currentUser(): Promise<UserDoc | null> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.toLowerCase();
  if (!email) return null;
  await db();
  const u = await User.findOne({ email }).lean<UserDoc>();
  if (!u || u.banned) return null;
  return u;
}

export async function currentAdmin(): Promise<UserDoc | null> {
  const u = await currentUser();
  return u && u.role === 'admin' ? u : null;
}
