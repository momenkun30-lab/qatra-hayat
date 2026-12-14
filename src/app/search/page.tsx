import type { Metadata } from 'next';
import { Info } from 'lucide-react';
import SearchForm from '@/components/SearchForm';
import QuoteCard from '@/components/QuoteCard';
import { getActiveBloodTypes, getStates, pickQuote } from '@/lib/data';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'ابحث عن متبرع بالدم',
  description: 'ابحث عن متبرع بالدم حسب الولاية وفصيلة الدم في كل ولايات السودان، بدون تسجيل.',
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const sp = await searchParams;
  const [states, bloodTypes, quote] = await Promise.all([getStates(), getActiveBloodTypes(), pickQuote('search')]);
  // تعبئة مسبقة للفصيلة عند القدوم من بطاقات إحصائيات الفصائل في الصفحة الرئيسية
  const defaultType = sp.type && bloodTypes.includes(sp.type) ? sp.type : undefined;

  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto max-w-xl">
        <h1 className="text-[30px] font-bold leading-tight">نبحث معك عن متبرع</h1>
        <p className="mt-2 text-[17px] text-ink-soft">اكتب تفاصيل الحالة مرة واحدة، ونجهّز منها رسالة كاملة للمتبرع. لا تحتاج إلى أي حساب.</p>

        <div className="card mt-8 p-5 sm:p-7">
          <SearchForm states={states} bloodTypes={bloodTypes} defaultType={defaultType} />
        </div>

        <p className="mt-5 flex items-start gap-2 text-[14px] leading-6 text-ink-soft">
          <Info size={16} className="mt-1 shrink-0 text-nile" aria-hidden />
          نبدأ بولايتك، وإن لم نجد متبرعاً متاحاً نعرض عليك توسيع البحث للولايات المجاورة. لا نوسّع البحث إلا بموافقتك.
        </p>

        <div className="mt-10">
          <QuoteCard quote={quote} />
        </div>
      </div>
    </div>
  );
}
