import Link from 'next/link';
import { ArrowLeft, Headset, Info, ShieldCheck, Stethoscope } from 'lucide-react';
import Wordmark from './Wordmark';
import CopyrightSeal from './CopyrightSeal';
import SdGenesisFuture from './SdGenesisFuture';
import TimePortal from './TimePortal';
import SdgCrownFrame from './SdgCrownFrame';

/** بطاقات القوالب الثلاثة بنفس لون كل قالب: زمردي · ذهبي · فضي */
const INFO = [
  { href: '/guidelines', label: 'الإرشادات الطبية', tone: 'med', icon: <Stethoscope size={22} aria-hidden /> },
  { href: '/about', label: 'عن المنصة', tone: 'about', icon: <Info size={22} aria-hidden /> },
  { href: '/contact', label: 'التواصل والدعم', tone: 'contact', icon: <Headset size={22} aria-hidden /> },
] as const;

/**
 * التذييل بالترتيب:
 * روابط المنصة والتنبيه المهم ← القوالب الثلاثة (الإرشادات الطبية · عن المنصة · التواصل والدعم)
 * ← إطار «حيثما تجد SD تجد المستقبل» ← بوابة الزمن ← قالب تطوير الشركة (إطار مزخرف) ← حقوق الملكية.
 */
export default function Footer() {
  return (
    <footer className="mt-20">
      <div className="border-t border-line bg-white">
        <div className="container-qh grid gap-10 py-12 md:grid-cols-[1.4fr_1fr]">
          <div>
            <Wordmark />
            <p className="mt-4 max-w-sm text-[15px] leading-7 text-ink-soft">
              منصة تربط من يحتاج إلى الدم بمتبرعين متطوعين في كل ولايات السودان. مجانية بالكامل، بلا وسطاء.
            </p>
          </div>
          <nav aria-label="روابط المنصة" className="grid content-start gap-4 text-[15px]">
            {/* الأزرار الرئيسية بإطارات محفورة: ذهبي · فضي · أخضر زمردي */}
            <div className="flex flex-wrap gap-3">
              <Link href="/search" className="sdg-groove sdg-groove--gold">ابحث عن متبرع</Link>
              <Link href="/login" className="sdg-groove sdg-groove--silver">سجّل كمتبرع</Link>
              <a href="/?intro=cinema" className="sdg-groove sdg-groove--emerald">شاهد الافتتاحية مجدداً</a>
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

        {/* القوالب الثلاثة */}
        <div className="container-qh pb-4">
          <nav aria-label="صفحات المعلومات" className="qh-infocards">
            {INFO.map((c) => (
              <Link key={c.href} href={c.href} className={`qh-infocard qh-infocard--${c.tone}`}>
                <span className="qh-infocard__icon">{c.icon}</span>
                <span className="qh-infocard__label">{c.label}</span>
                <ArrowLeft size={18} aria-hidden className="qh-infocard__arrow" />
              </Link>
            ))}
          </nav>
        </div>

        {/* إطار «حيثما تجد SD تجد المستقبل» فوق قالب تطوير الشركة مباشرة */}
        <div className="container-qh sdg-future-section">
          <SdGenesisFuture />
        </div>

        {/* بوابة الزمن: بين إطار «حيثما تجد SD» وقالب تطوير الشركة */}
        <div className="container-qh qh-portal-section">
          <TimePortal variant="full" />
        </div>

        {/* قالب تطوير الشركة (النص كما هو) داخل إطار مزخرف بتاج ودائرة الشعار */}
        <div className="container-qh sdg-future-section">
          <SdgCrownFrame label="تطوير شركة أس دي جينيسس للتكنولوجيا الحديثة المحدودة" bodyClassName="sdg-dev">
            <p className="sdg-dev__ar">تطوير شركة أس دي جينيسس للتكنولوجيا الحديثة المحدودة</p>
            <p className="sdg-dev__en" dir="ltr">
              Developed by SD GENESIS for Modern Technology Co., Ltd.
            </p>
          </SdgCrownFrame>
        </div>

        <div className="sdg-copyright">
          <CopyrightSeal />
          <p className="sdg-copy">جميع حقوق الملكية محفوظة © 2026</p>
        </div>
      </div>
    </footer>
  );
}
