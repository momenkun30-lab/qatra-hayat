import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import Wordmark from './Wordmark';
import CopyrightSeal from './CopyrightSeal';

/**
 * التذييل: يبدأ بهوية الشركة المطورة (تأتي مباشرة بعد خريطة طريقة العمل في الرئيسية)،
 * ثم روابط المنصة والتنبيه الطبي، وفي النهاية حقوق الملكية.
 */
export default function Footer() {
  return (
    <footer className="mt-20">
      <div className="sdg-dev">
        <div className="container-qh">
          <p className="sdg-dev__ar">تطوير شركة أس دي جينيسس للتكنولوجيا الحديثة المحدودة</p>
          <p className="sdg-dev__en" dir="ltr">
            Developed by SD GENESIS for Modern Technology Co., Ltd.
          </p>
        </div>
      </div>

      <div className="border-t border-line bg-white">
        <div className="container-qh grid gap-10 py-12 md:grid-cols-[1.4fr_1fr]">
          <div>
            <Wordmark />
            <p className="mt-4 max-w-sm text-[15px] leading-7 text-ink-soft">
              منصة سودانية تربط من يحتاج إلى الدم بمتبرعين متطوعين في كل ولايات السودان. مجانية بالكامل، بلا وسطاء.
            </p>
          </div>
          <nav aria-label="روابط المنصة" className="grid content-start gap-4 text-[15px]">
            {/* الأزرار الرئيسية بإطارات محفورة: ذهبي · فضي · أخضر زمردي */}
            <div className="flex flex-wrap gap-3">
              <Link href="/search" className="sdg-groove sdg-groove--gold">ابحث عن متبرع</Link>
              <Link href="/login" className="sdg-groove sdg-groove--silver">سجّل كمتبرع</Link>
              <a href="/?intro=cinema" className="sdg-groove sdg-groove--emerald">شاهد الافتتاحية مجدداً</a>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              <Link href="/guidelines" className="text-ink-soft hover:text-ink">الإرشادات الطبية</Link>
              <Link href="/about" className="text-ink-soft hover:text-ink">عن المنصة</Link>
              <Link href="/contact" className="text-ink-soft hover:text-ink">التواصل والدعم</Link>
            </div>
          </nav>
        </div>

        {/* تنبيه مهم: إطار مستقل بارز، وعنوان كبير، ونص أسود كبير على خلفية فاتحة */}
        <div className="container-qh pb-12">
          <section className="qh-alert" aria-labelledby="qh-alert-title">
            <h2 id="qh-alert-title" className="qh-alert__title">
              <ShieldCheck size={30} aria-hidden className="qh-alert__icon" />
              تنبيه مهم
            </h2>
            <div className="qh-alert__body">
              <p>
                قطرة حياة وسيلة تواصل فقط، وليست بديلاً عن المستشفيات وبنوك الدم والفحوصات الطبية. يتم كل تبرع داخل منشأة صحية. لا بيع ولا شراء للدم.
              </p>
            </div>
          </section>
        </div>
        <div className="sdg-copyright">
          <CopyrightSeal />
          <p className="sdg-copy">جميع حقوق الملكية محفوظة © 2026</p>
        </div>
      </div>
    </footer>
  );
}
