import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { Menu, UserRound } from 'lucide-react';
import { authOptions } from '@/lib/auth';
import Wordmark from './Wordmark';

const NAV = [
  { href: '/search', label: 'ابحث عن متبرع' },
  { href: '/guidelines', label: 'الإرشادات الطبية' },
  { href: '/about', label: 'عن المنصة' },
  { href: '/contact', label: 'تواصل معنا' },
];

export default async function Header() {
  const session = await getServerSession(authOptions).catch(() => null);
  const signedIn = Boolean(session?.user);
  const isAdmin = session?.user?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="container-qh flex h-16 items-center justify-between gap-4">
        <Wordmark />

        <nav aria-label="القائمة الرئيسية" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-xl px-3 py-2 text-[15px] text-ink-soft transition-colors hover:bg-mist hover:text-ink">
              {n.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin" className="rounded-xl px-3 py-2 text-[15px] font-semibold text-nile hover:bg-nile-soft">
              الإدارة
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <Link href={signedIn ? '/profile' : '/login'} className="btn-secondary min-h-[42px] px-4 text-[15px]">
            <UserRound size={18} aria-hidden />
            {signedIn ? 'ملفي' : 'سجّل كمتبرع'}
          </Link>

          <details className="relative md:hidden">
            <summary className="btn-ghost min-h-[42px] list-none px-3 [&::-webkit-details-marker]:hidden" aria-label="القائمة">
              <Menu size={22} aria-hidden />
            </summary>
            <div className="card absolute end-0 top-12 z-50 w-56 p-2">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-xl px-3 py-2.5 text-[16px] hover:bg-mist">
                  {n.label}
                </Link>
              ))}
              {isAdmin && (
                <Link href="/admin" className="block rounded-xl px-3 py-2.5 text-[16px] font-semibold text-nile hover:bg-nile-soft">
                  لوحة الإدارة
                </Link>
              )}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
