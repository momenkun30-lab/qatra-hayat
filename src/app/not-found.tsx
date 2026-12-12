import Link from 'next/link';
import DropMark from '@/components/DropMark';

export default function NotFound() {
  return (
    <div className="container-qh flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <DropMark size={56} />
      <h1 className="mt-6 text-[26px] font-bold">الصفحة غير موجودة</h1>
      <p className="mt-2 text-ink-soft">ربما تغيّر الرابط. يمكنك العودة للبحث عن متبرع مباشرة.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/search" className="btn-primary">ابحث عن متبرع</Link>
        <Link href="/" className="btn-secondary">الرئيسية</Link>
      </div>
    </div>
  );
}
