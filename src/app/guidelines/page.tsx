import type { Metadata } from 'next';
import { AlertCircle, CheckCircle2, Clock, Stethoscope } from 'lucide-react';

export const metadata: Metadata = {
  title: 'الإرشادات الطبية',
  description: 'شروط التبرع بالدم العامة وفترات الراحة بين التبرعات، وفق إرشادات منظمة الصحة العالمية.',
};

const INTERVALS = [
  { type: 'دم كامل — رجال', days: '12 أسبوعاً' },
  { type: 'دم كامل — نساء', days: '16 أسبوعاً' },
  { type: 'صفائح أو بلازما بالفصادة', days: 'أسبوعان' },
  { type: 'كريات حمراء مزدوجة', days: '26 أسبوعاً' },
];

export default function GuidelinesPage() {
  return (
    <div className="container-qh py-12 sm:py-16">
      <article className="mx-auto max-w-2xl">
        <h1 className="text-[32px] font-bold leading-tight">الإرشادات الطبية</h1>
        <p className="mt-3 rounded-card bg-nile-soft p-4 text-[16px] leading-8 text-ink">
          <Stethoscope size={18} className="me-1.5 inline text-nile" aria-hidden />
          هذه معلومات عامة للتوعية. القرار النهائي في أهلية أي متبرع يعود دائماً لبنك الدم أو الطبيب بعد الفحص، وتختلف المعايير الوطنية من بلد لآخر.
        </p>

        <section className="mt-10">
          <h2 className="flex items-center gap-2 text-[22px] font-bold">
            <CheckCircle2 size={22} className="text-ok" aria-hidden />
            شروط عامة للتبرع
          </h2>
          <ul className="mt-4 grid gap-3 text-[16px] leading-8">
            <li className="card p-4">العمر بين 18 و65 عاماً في أغلب الدول.</li>
            <li className="card p-4">وزن لا يقل عن 45 كيلوغراماً في بعض الدول للتبرع بالدم الكامل.</li>
            <li className="card p-4">أن تكون بصحة جيدة يوم التبرع، وأن يكون مستوى الهيموغلوبين ضمن الحد المطلوب (يقيسه بنك الدم).</li>
            <li className="card p-4">بعد علاج أسنان بسيط انتظر 24 ساعة، وبعد علاج كبير انتظر شهراً.</li>
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="flex items-center gap-2 text-[22px] font-bold">
            <Clock size={22} className="text-wait" aria-hidden />
            الحد الأدنى بين تبرعين
          </h2>
          <p className="mt-2 text-[15px] text-ink-soft">هذه الفترات تحسبها المنصة تلقائياً عندما تسجّل تبرعك.</p>
          <div className="card mt-4 overflow-hidden">
            <table className="w-full text-[16px]">
              <thead className="bg-mist text-[14px] text-ink-soft">
                <tr>
                  <th className="px-4 py-3 text-start font-semibold">نوع التبرع</th>
                  <th className="px-4 py-3 text-start font-semibold">الانتظار</th>
                </tr>
              </thead>
              <tbody>
                {INTERVALS.map((r) => (
                  <tr key={r.type} className="border-t border-line">
                    <td className="px-4 py-3">{r.type}</td>
                    <td className="px-4 py-3 font-semibold">{r.days}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[14px] leading-7 text-ink-soft">
            إن حدد لك بنك الدم أو الطبيب موعداً أبعد بسبب الحمل أو دواء أو مرض أو سفر، أدخله في ملفك وسنعتمده.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="flex items-center gap-2 text-[22px] font-bold">
            <AlertCircle size={22} className="text-brand" aria-hidden />
            لا تتبرع إذا
          </h2>
          <ul className="mt-4 grid gap-2 text-[16px] leading-8 text-ink">
            <li>• شعرت بتعب أو حمّى أو كنت مريضاً يوم التبرع.</li>
            <li>• كان التبرع قد يضر بصحتك؛ سلامتك أولاً.</li>
            <li>• طلب منك أحد مقابلاً مادياً، أو عرضت عليك مقابلاً؛ أبلغنا فوراً.</li>
          </ul>
        </section>

        <section className="card mt-12 p-6">
          <h2 className="text-[19px] font-bold">قبل التبرع وبعده</h2>
          <ul className="mt-3 grid gap-2 text-[16px] leading-8 text-ink-soft">
            <li>تناول وجبة خفيفة واشرب ماءً كافياً قبل التبرع.</li>
            <li>احمل بطاقة هويتك، واذكر لبنك الدم أي أدوية تتناولها.</li>
            <li>استرح بعد التبرع، واشرب سوائل إضافية، وتجنّب المجهود الشاق بقية اليوم.</li>
          </ul>
        </section>

        <p className="mt-10 text-[13px] leading-6 text-ink-soft">
          المصادر: منظمة الصحة العالمية — «من يستطيع التبرع بالدم» وإرشادات اختيار المتبرعين (2012)، ودليل خدمات نقل الدم في المملكة المتحدة JPAC.
        </p>
      </article>
    </div>
  );
}
