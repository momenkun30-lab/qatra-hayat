import { cache } from 'react';
import { cookies } from 'next/headers';
import { adminAuth } from './firebase-admin';
import { db } from './db';
import { C, fromSnap, type UserDoc } from './models';

/**
 * تسجيل الدخول عبر Firebase Authentication (Google):
 * المتصفح يسجّل الدخول مع Google، ثم يرسل رمز الهوية إلى /api/session،
 * والخادم يتحقق منه ويُصدر «كوكي جلسة» محمياً (httpOnly) لمدة 14 يوماً.
 * الصلاحيات تُقرأ دائماً من Firestore (المصدر الموثوق)، لا من المتصفح.
 */
export const SESSION_COOKIE = '__session';
export const SESSION_MS = 14 * 24 * 60 * 60 * 1000; // أقصى مدة يسمح بها Firebase

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** المستخدم الحالي (يتجاهل المحظورين). مُخزَّن مؤقتاً خلال الطلب الواحد. */
export const currentUser = cache(async (): Promise<UserDoc | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(token);
    const fs = await db();
    const user = fromSnap<UserDoc>(await fs.collection(C.users).doc(decoded.uid).get());
    if (!user || user.banned) return null;
    return user;
  } catch {
    return null;
  }
});

export async function currentAdmin(): Promise<UserDoc | null> {
  const u = await currentUser();
  return u && u.role === 'admin' ? u : null;
}
