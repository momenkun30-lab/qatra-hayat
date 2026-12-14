import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { currentAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'لوحة الإدارة', robots: { index: false, follow: false } };

const NAV = [
  { href: '/admin', label: 'نظرة عامة' },
  { href: '/admin/donors', label: 'المتبرعون' },
  { href: '/admin/users', label: 'الحسابات' },
  { href: '/admin/requests', label: 'طلبات الدم' },
  { href: '/admin/donations', label: 'التبرعات' },
  { href: '/admin/reports', label: 'البلاغات' },
  { href: '/admin/states', label: 'الولايات' },
  { href: '/admin/blood-types', label: 'فصائل الدم' },
  { href: '/admin/content', label: 'المحتوى' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  // لا نكشف وجود اللوحة لغير المديرين
  if (!admin) notFound();

  return (
    <div className="container-qh py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[24px] font-bold">لوحة الإدارة</h1>
        <span className="ltr text-[13px] text-ink-soft">{admin.email}</span>
      </div>
      <nav aria-label="أقسام الإدارة" className="-mx-5 mt-5 overflow-x-auto px-5">
        <ul className="flex min-w-max gap-1.5 border-b border-line pb-3">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} className="block rounded-xl px-3.5 py-2 text-[14px] font-semibold text-ink-soft hover:bg-mist hover:text-ink">
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-6">{children}</div>
    </div>
  );
}
