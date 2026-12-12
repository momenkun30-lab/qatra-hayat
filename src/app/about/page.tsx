import type { Metadata } from 'next';
import Link from 'next/link';
import { Eye, HandHeart, Lock, Map, ShieldCheck } from 'lucide-react';
import QuoteCard from '@/components/QuoteCard';
import DropMark from '@/components/DropMark';
import { pickQuotes } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'عن المنصة',
  description: 'قطرة حياة منصة سودانية مجانية تربط المحتاجين إلى الدم بالمتبرعين في كل الولايات.',
};

export default async function AboutPage() {
  const quotes = await pickQuotes('about');
  return (
    <div className="container-qh py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <DropMark size={52} sunClassName="qh-sun-loop" />
        <h1 className="mt-5 text-[32px] font-bold leading-tight">عن قطرة حياة</h1>
        <p className="mt-4 text-[18px] leading-9 text-ink-soft">
          قطرة حياة مبادرة سودانية رقمية تهدف إلى أن يجد كل من يحتاج إلى الدم متبرعاً قريباً منه خلال دقائق، في أي ولاية من ولايات السودان الثماني عشرة. المنصة مجانية بالكامل، بلا إعلانات ولا وسطاء.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <Value icon={<HandHeart size={20} aria-hidden />} title="العطاء الطوعي">التبرع بالدم عطاء بلا مقابل. أي طلب مال من أي طرف مخالف لشروط المنصة.</Value>
          <Value icon={<Map size={20} aria-hidden />} title="كل السودان">بحث يبدأ من ولايتك ويتوسع للولايات المجاورة باختيارك.</Value>
          <Value icon={<Lock size={20} aria-hidden />} title="الخصوصية">لا يظهر رقم أي متبرع إلا بموافقته، ونحدّ من جمع الأرقام آلياً.</Value>
          <Value icon={<ShieldCheck size={20} aria-hidden />} title="سلامة المتبرع">فترات راحة تلقائية بعد كل تبرع وفق الإرشادات الطبية العالمية.</Value>
        </div>

        <div className="mt-10 grid gap-4">
          {quotes.map((q, i) => (
            <QuoteCard key={i} quote={q} />
          ))}
        </div>

        <section className="card mt-10 p-6">
          <h2 className="flex items-center gap-2 text-[19px] font-bold">
            <Eye size={20} className="text-nile" aria-hidden />
            ما الذي لا تقوم به المنصة
          </h2>
          <p className="mt-2 text-[16px] leading-8 text-ink-soft">
            قطرة حياة ليست بنك دم ولا مستشفى، ولا تفحص الدم ولا تضمن أهلية أي متبرع. دورها الوحيد هو تسهيل التواصل. الفحص والتبرع والنقل تتم دائماً داخل المنشآت الصحية المعتمدة.
          </p>
        </section>

        <p className="mt-10 text-[15px] text-ink-soft">
          تطوير وتشغيل: <b className="text-ink">شركة إس دي جينيسس للتكنولوجيا الحديثة المحدودة</b>.{' '}
          <Link href="/contact" className="font-semibold text-brand hover:underline">تواصل معنا</Link>
        </p>
      </div>
    </div>
  );
}

function Value({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blush text-brand">{icon}</span>
      <h3 className="mt-3 text-[17px] font-bold">{title}</h3>
      <p className="mt-1 text-[15px] leading-7 text-ink-soft">{children}</p>
    </div>
  );
}
