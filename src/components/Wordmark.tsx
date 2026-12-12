import Link from 'next/link';
import DropMark from './DropMark';

export default function Wordmark({ compact = false, tone = 'dark' }: { compact?: boolean; tone?: 'dark' | 'light' }) {
  const light = tone === 'light';
  return (
    <Link href="/" className="qh-wm group inline-flex items-center gap-2.5 rounded-xl" aria-label="قطرة حياة — الرئيسية">
      {/* data-brand-drop: هدف انتقال الافتتاحية — القطرة الحمراء تستقر هنا */}
      <span data-brand-drop className="block">
        <DropMark size={compact ? 26 : 30} className="block transition-transform duration-200 group-hover:-translate-y-0.5" />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`qh-wm__name text-[19px] font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>قطرة حياة</span>
        {!compact && (
          <span className={`qh-wm__sub ltr mt-1 text-[10px] font-semibold tracking-[0.28em] ${light ? 'text-white/55' : 'text-ink-soft'}`}>QATRA HAYAT</span>
        )}
      </span>
    </Link>
  );
}
