import { currentUser } from '@/lib/auth';
import Wordmark from './Wordmark';
import BrandOrb from './BrandOrb';
import NavMenu, { type NavItem } from './NavMenu';
import TimePortal from './TimePortal';

const NAV: NavItem[] = [
  { href: '/search', label: 'ابحث عن متبرع' },
  { href: '/requests', label: 'طلبات الدم' },
  { href: '/guidelines', label: 'الإرشادات الطبية' },
  { href: '/about', label: 'عن المنصة' },
  { href: '/contact', label: 'تواصل معنا' },
];

/**
 * الشريط العلوي الثابت: قطرة حياة يميناً · الدائرة المركزية في المنتصف · بوابة الزمن المصغرة · زر القائمة يساراً.
 * زر «سجّل كمتبرع» أُزيل من الشريط نفسه؛ رابط الحساب باقٍ داخل القائمة ووظيفة التسجيل كما هي.
 */
export default async function Header() {
  const user = await currentUser().catch(() => null);
  const signedIn = Boolean(user);
  const isAdmin = user?.role === 'admin';

  const items: NavItem[] = [
    signedIn ? { href: '/profile', label: 'ملفي', accent: 'account' } : { href: '/login', label: 'سجّل كمتبرع', accent: 'account' },
    ...NAV,
    ...(isAdmin ? [{ href: '/admin', label: 'لوحة الإدارة', accent: 'admin' } as NavItem] : []),
  ];

  return (
    <header className="qh-topbar sticky top-0 z-40">
      <div className="container-qh relative flex h-[72px] items-center justify-between">
        <Wordmark tone="light" />
        <BrandOrb />
        {/* نسخة مصغرة من بوابة الزمن بين الدائرة المركزية وزر القائمة */}
        <TimePortal variant="mini" />
        <NavMenu items={items} />
      </div>
    </header>
  );
}
