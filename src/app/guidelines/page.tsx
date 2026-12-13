import type { Metadata } from 'next';
import {
  AlertCircle,
  Bed,
  BookOpen,
  CheckCircle2,
  Clock,
  Droplets,
  HeartPulse,
  Pill,
  Scale,
  ShieldAlert,
  Ban,
  Stethoscope,
  Thermometer,
  UserCheck,
  Utensils,
} from 'lucide-react';
import InfoTemplate, { TplHeading } from '@/components/info/InfoTemplate';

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

const CONDITIONS = [
  { icon: <UserCheck size={20} aria-hidden />, text: 'العمر بين 18 و65 عاماً في أغلب الدول.' },
  { icon: <Scale size={20} aria-hidden />, text: 'وزن لا يقل عن 45 كيلوغراماً في بعض الدول للتبرع بالدم الكامل.' },
  {
    icon: <HeartPulse size={20} aria-hidden />,
    text: 'أن تكون بصحة جيدة يوم التبرع، وأن يكون مستوى الهيموغلوبين ضمن الحد المطلوب (يقيسه بنك الدم).',
  },
  { icon: <Stethoscope size={20} aria-hidden />, text: 'بعد علاج أسنان بسيط انتظر 24 ساعة، وبعد علاج كبير انتظر شهراً.' },
];

const DONT = [
  { icon: <Thermometer size={20} aria-hidden />, text: 'شعرت بتعب أو حمّى أو كنت مريضاً يوم التبرع.' },
  { icon: <ShieldAlert size={20} aria-hidden />, text: 'كان التبرع قد يضر بصحتك؛ سلامتك أولاً.' },
  { icon: <Ban size={20} aria-hidden />, text: 'طلب منك أحد مقابلاً مادياً، أو عرضت عليك مقابلاً؛ أبلغنا فوراً.' },
];

const CARE = [
  { icon: <Utensils size={20} aria-hidden />, text: 'تناول وجبة خفيفة واشرب ماءً كافياً قبل التبرع.' },
  { icon: <Pill size={20} aria-hidden />, text: 'احمل بطاقة هويتك، واذكر لبنك الدم أي أدوية تتناولها.' },
  { icon: <Bed size={20} aria-hidden />, text: 'استرح بعد التبرع، واشرب سوائل إضافية، وتجنّب المجهود الشاق بقية اليوم.' },
];

export default function GuidelinesPage() {
  return (
    <InfoTemplate
      tone="med"
      icon={<Stethoscope size={28} aria-hidden />}
      title="الإرشادات الطبية"
      lead={
        <p className="qh-tpl__note">
          <Stethoscope size={18} className="qh-tpl__noteicon" aria-hidden />
          هذه معلومات عامة للتوعية. القرار النهائي في أهلية أي متبرع يعود دائماً لبنك الدم أو الطبيب بعد الفحص، وتختلف المعايير الوطنية من بلد لآخر.
        </p>
      }
    >
      <section className="qh-tpl__section">
        <TplHeading icon={<CheckCircle2 size={22} aria-hidden />}>شروط عامة للتبرع</TplHeading>
        <ul className="qh-tpl__grid">
          {CONDITIONS.map((c) => (
            <li key={c.text} className="qh-tpl__cell">
              <span className="qh-tpl__icon">{c.icon}</span>
              <span>{c.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="qh-tpl__section">
        <TplHeading icon={<Clock size={22} aria-hidden />}>الحد الأدنى بين تبرعين</TplHeading>
        <p className="qh-tpl__muted">هذه الفترات تحسبها المنصة تلقائياً عندما تسجّل تبرعك.</p>
        <div className="qh-tpl__table">
          <table>
            <thead>
              <tr>
                <th scope="col">نوع التبرع</th>
                <th scope="col">الانتظار</th>
              </tr>
            </thead>
            <tbody>
              {INTERVALS.map((r) => (
                <tr key={r.type}>
                  <td>
                    <Droplets size={16} aria-hidden className="qh-tpl__tdicon" />
                    {r.type}
                  </td>
                  <td className="qh-tpl__strong">{r.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="qh-tpl__muted">
          إن حدد لك بنك الدم أو الطبيب موعداً أبعد بسبب الحمل أو دواء أو مرض أو سفر، أدخله في ملفك وسنعتمده.
        </p>
      </section>

      <section className="qh-tpl__section qh-tpl__section--warn">
        <TplHeading icon={<AlertCircle size={22} aria-hidden />}>لا تتبرع إذا</TplHeading>
        <ul className="qh-tpl__list">
          {DONT.map((c) => (
            <li key={c.text} className="qh-tpl__cell qh-tpl__cell--warn">
              <span className="qh-tpl__icon">{c.icon}</span>
              <span>{c.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="qh-tpl__section">
        <TplHeading icon={<Droplets size={22} aria-hidden />}>قبل التبرع وبعده</TplHeading>
        <ul className="qh-tpl__list">
          {CARE.map((c) => (
            <li key={c.text} className="qh-tpl__cell">
              <span className="qh-tpl__icon">{c.icon}</span>
              <span>{c.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="qh-tpl__source">
        <BookOpen size={16} aria-hidden className="qh-tpl__noteicon" />
        المصادر: منظمة الصحة العالمية — «من يستطيع التبرع بالدم» وإرشادات اختيار المتبرعين (2012)، ودليل خدمات نقل الدم في المملكة المتحدة JPAC.
      </p>
    </InfoTemplate>
  );
}
