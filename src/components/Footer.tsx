import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import Wordmark from './Wordmark';
import SdGenesisCredit from './SdGenesisCredit';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="container-qh grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-4 max-w-sm text-[15px] leading-7 text-ink-soft">
            منصة سودانية تربط من يحتاج إلى الدم بمتبرعين متطوعين في كل ولايات السودان. مجانية بالكامل، بلا وسطاء.
          </p>
        </div>
        <nav aria-label="روابط المنصة" className="grid content-start gap-2 text-[15px]">
          <Link href="/search" className="text-ink-soft hover:text-ink">ابحث عن متبرع</Link>
          <Link href="/login" className="text-ink-soft hover:text-ink">سجّل كمتبرع</Link>
          <Link href="/guidelines" className="text-ink-soft hover:text-ink">الإرشادات الطبية</Link>
          <Link href="/about" className="text-ink-soft hover:text-ink">عن المنصة</Link>
          <Link href="/contact" className="text-ink-soft hover:text-ink">التواصل والدعم</Link>
          <a href="/?intro=cinema" className="text-ink-soft hover:text-ink">شاهد الافتتاحية مجدداً</a>
        </nav>
        <div className="rounded-card bg-mist p-4 text-[14px] leading-6 text-ink-soft">
          <p className="flex items-center gap-2 font-semibold text-ink">
            <ShieldCheck size={18} className="text-nile" aria-hidden />
            تنبيه مهم
          </p>
          <p className="mt-2">
            قطرة حياة وسيلة تواصل فقط، وليست بديلاً عن المستشفيات وبنوك الدم والفحوصات الطبية. يتم كل تبرع داخل منشأة صحية. لا بيع ولا شراء للدم.
          </p>
        </div>
      </div>
      <div className="flex flex-col items-center gap-3 border-t border-line py-6 text-center text-[13px] text-ink-soft">
        <SdGenesisCredit variant="footer" />
        <p>
          © {new Date().getFullYear()} قطرة حياة · تطوير{' '}
          <span className="font-semibold text-ink">شركة إس دي جينيسس للتكنولوجيا الحديثة المحدودة</span>
        </p>
      </div>
    </footer>
  );
}
