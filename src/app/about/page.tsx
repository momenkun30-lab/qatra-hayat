import type { Metadata } from 'next';
import Link from 'next/link';
import { Eye, HandHeart, Lock, Map, ShieldCheck } from 'lucide-react';
import QuoteCard from '@/components/QuoteCard';
import DropMark from '@/components/DropMark';
import InfoTemplate, { TplHeading } from '@/components/info/InfoTemplate';
import { pickQuotes } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'عن المنصة',
  description: 'قطرة حياة منصة مجانية تربط المحتاجين إلى الدم بالمتبرعين في كل الولايات.',
};

export default async function AboutPage() {
  const quotes = await pickQuotes('about');
  return (
    <InfoTemplate
      tone="about"
      icon={<DropMark size={34} sunClassName="qh-sun-loop" />}
      title="عن المنصة"
      lead={
        <p className="qh-tpl__lead-text">
          قطرة حياة مبادرة رقمية تهدف إلى أن يجد كل من يحتاج إلى الدم متبرعاً قريباً منه خلال دقائق، في أي ولاية من ولايات السودان الثماني عشرة. المنصة مجانية بالكامل، بلا إعلانات ولا وسطاء.
        </p>
      }
    >
      <div className="qh-tpl__grid">
        <Value icon={<HandHeart size={20} aria-hidden />} title="العطاء الطوعي">التبرع بالدم عطاء بلا مقابل. أي طلب مال من أي طرف مخالف لشروط المنصة.</Value>
        <Value icon={<Map size={20} aria-hidden />} title="كل السودان">بحث يبدأ من ولايتك ويتوسع للولايات المجاورة باختيارك.</Value>
        <Value icon={<Lock size={20} aria-hidden />} title="الخصوصية">لا يظهر رقم أي متبرع إلا بموافقته، ونحدّ من جمع الأرقام آلياً.</Value>
        <Value icon={<ShieldCheck size={20} aria-hidden />} title="سلامة المتبرع">فترات راحة تلقائية بعد كل تبرع وفق الإرشادات الطبية العالمية.</Value>
      </div>

      {quotes.some(Boolean) && (
        <div className="qh-tpl__quotes">
          {quotes.map((q, i) => (
            <QuoteCard key={i} quote={q} tone="dark" />
          ))}
        </div>
      )}

      <section className="qh-tpl__section qh-tpl__panel">
        <TplHeading icon={<Eye size={20} aria-hidden />}>ما الذي لا تقوم به المنصة</TplHeading>
        <p className="qh-tpl__text">
          قطرة حياة ليست بنك دم ولا مستشفى، ولا تفحص الدم ولا تضمن أهلية أي متبرع. دورها الوحيد هو تسهيل التواصل. الفحص والتبرع والنقل تتم دائماً داخل المنشآت الصحية المعتمدة.
        </p>
      </section>

      <p className="qh-tpl__credit">
        <span>
          تطوير وتشغيل: <b>شركة إس دي جينيسس للتكنولوجيا الحديثة المحدودة</b>.
        </span>
        <Link href="/contact" className="sdg-groove sdg-groove--gold qh-tpl__creditbtn">
          تواصل معنا
        </Link>
      </p>
    </InfoTemplate>
  );
}

function Value({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="qh-tpl__cell qh-tpl__cell--stack">
      <span className="qh-tpl__icon">{icon}</span>
      <h3 className="qh-tpl__h3">{title}</h3>
      <p className="qh-tpl__cellp">{children}</p>
    </div>
  );
}
