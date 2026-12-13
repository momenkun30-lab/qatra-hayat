import Link from 'next/link';
import { ArrowLeft, HandHeart, Search } from 'lucide-react';
import IntroGate from '@/components/IntroGate';
import ArteryTitle from '@/components/ArteryTitle';
import SdGenesisShowcase from '@/components/SdGenesisShowcase';
import { pickQuote } from '@/lib/data';
import { getBloodStats, getLeaderboard } from '@/lib/stats';
import DonorLeaderboard from '@/components/stats/DonorLeaderboard';
import BloodStats from '@/components/stats/BloodStats';
import WorkflowMap from '@/components/stats/WorkflowMap';
import HeroBloodstream from '@/components/HeroBloodstream';
import DuaPanel from '@/components/DuaPanel';
import { HERO_INTRO_TEXT } from '@/lib/content';

export const dynamic = 'force-dynamic';

/* النص التعريفي كما كتبه فريق SD GENESIS، مرة واحدة فقط.
   الجزء الظاهر ينتهي عند «قبل أن يفوت الأوان.»، والباقي يظهر بزر «إظهار المزيد». */
const ABOUT_LEAD =
  'قطرة حياة ليس موقعاً تملأ فيه استمارة وتنتظر، قطرة حياة ليس دليلاً لأرقام مستشفيات، قطرة حياة ليس منشوراً يُكتب فيه "نرجو التبرع بفصيلة معينة"، قطرة حياة هو الجهاز العصبي الرقمي للبقاء البشري، هو الشبكة التي تلغي المسافة بين من يملك الحياة في عروقه ومن يحتاجها في غرفة عمليات، في SD GENESIS أدركنا أن الناس لا يموتون لأن الدم غير موجود في العالم، يموتون لأن الدم يسري في عروق شخص يمشي في الشارع والحاجة إليه على بعد ثلاثة كيلومترات والزمن ينفد، المشكلة لم تكن في العطاء، المشكلة كانت في التوقيت والمكان، لذلك لم نبنِ موقعاً يطلب منك أن تبحث عن مريض، بنينا نظاماً يجعل المريض يجدك قبل أن يفوت الأوان.';
const ABOUT_REST = [
  'حين تسجل في قطرة حياة أنت لا تنشئ حساباً، أنت تضع نفسك في حالة استعداد، تسجل فصيلة دمك وموقعك وتؤكد أنك جاهز، تصبح جزءاً من الاحتياطي الاستراتيجي النابض لمدينتك، وفي اللحظة التي يُعلن فيها نظام المستشفى عن نقص حاد في فصيلة دمك لا ننشر منشوراً نرجو فيه المشاركة، النظام يرسل لك إشارة مباشرة، يخبرك أن هناك قلباً يتوقف الآن وأن قطرتك هي الفاصل بين النبض والصمت، يوجهك لأقرب نقطة ويحجز دورك ويؤكد وصولك.',
  'بلغة البرمجة هو خوارزميات فائقة السرعة تطابق فصيلة الدم والموقع الجغرافي والحاجة الملحة في أجزاء من الثانية، بلغة الواقع هو رادار للحياة لا ينام، هو البنية التحتية التي تحوّل دمك من سائل صامت في جسدك إلى شبكة إنقاذ فورية تعمل وأنت نائم وأنت تعمل وأنت تقرأ هذه الكلمات.',
  'قطرة حياة هو المكان الذي لا يُطلب منك فيه أن تكون بطلاً، بل يُطلب منك فقط أن تكون موجوداً، أن تسجل، أن تقول أنا هنا، والباقي يتكفل به النظام، لأن الموت بسبب تأخر المعلومة أو غياب التنسيق هو فشل تقني، ونحن في SD GENESIS لا نقبل بالفشل.',
];

export default async function HomePage() {
  const [introQuote, leaders, bloodStats] = await Promise.all([pickQuote('intro'), getLeaderboard(), getBloodStats()]);

  return (
    <>
      <IntroGate quote={introQuote?.text ?? 'قد تكون قطرة دم منك بداية حياة جديدة.'} />

      {/* ── القسم الرئيسي: عنوان الشريان النابض + النص التعريفي فوق مجرى الدم + الخياران ── */}
      <section className="qh-hero">
        <HeroBloodstream />
        <div className="container-qh relative z-[1] pb-14 pt-12 sm:pb-20 sm:pt-16">
          <ArteryTitle />

          <p className="qh-hero-intro">{HERO_INTRO_TEXT}</p>

          <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-2">
            <ChoiceCard
              href="/search"
              tone="primary"
              icon={<Search size={26} aria-hidden />}
              title="أبحث عن متبرع بالدم"
              body="اختر الولاية وفصيلة الدم وتواصل مباشرة مع متبرعين متاحين. لا يحتاج إلى حساب."
              cta="ابحث الآن"
            />
            <ChoiceCard
              href="/login?next=/register"
              tone="calm"
              icon={<HandHeart size={26} aria-hidden />}
              title="أريد التبرع بالدم"
              body="سجّل بحساب Google في أقل من دقيقة، وكن قريباً ممن يحتاجك في ولايتك."
              cta="سجّل كمتبرع"
            />
          </div>
        </div>
      </section>

      {/* ── لوحة SD GENESIS التعريفية: تاج + إطار معدني + خلفية فضائية + شعار دائري ── */}
      <section className="container-qh sdg-showcase-section" aria-label="FROM SD GENESIS">
        <SdGenesisShowcase lead={ABOUT_LEAD} rest={ABOUT_REST} />
      </section>

      {/* ── القسم السفلي: لوحة AL RED LINE · فصائل الدم · خريطة طريقة العمل ── */}
      <section className="container-qh sdg-stats-section" aria-label="إحصائيات قطرة حياة">
        <div className="mx-auto grid max-w-4xl gap-10">
          <DonorLeaderboard rows={leaders} />
          <BloodStats data={bloodStats} />
        </div>
      </section>

      {/* ── قسم الدعاء: مباشرة قبل الخريطة ── */}
      <section className="container-qh qh-dua-section" aria-label="دعاء">
        <DuaPanel />
      </section>

      <section className="container-qh mt-16" aria-labelledby="how">
        <WorkflowMap />
      </section>
    </>
  );
}

function ChoiceCard(props: { href: string; tone: 'primary' | 'calm'; icon: React.ReactNode; title: string; body: string; cta: string }) {
  const primary = props.tone === 'primary';
  return (
    <Link
      href={props.href}
      className={`group relative flex flex-col overflow-hidden rounded-[22px] p-6 transition-all duration-200 hover:-translate-y-1 active:scale-[0.99] sm:p-7 ${
        primary ? 'bg-brand text-white shadow-glow' : 'card hover:border-brand/25'
      }`}
    >
      {primary && (
        <span aria-hidden className="absolute -end-16 -top-16 h-48 w-48 rounded-full bg-white/10 transition-transform duration-500 group-hover:scale-125" />
      )}
      <span className={`relative flex h-14 w-14 items-center justify-center rounded-2xl ${primary ? 'bg-white/15' : 'bg-brand-blush text-brand'}`}>
        {props.icon}
      </span>
      <span className="relative mt-5 text-[22px] font-bold leading-8">{props.title}</span>
      <span className={`relative mt-2 text-[16px] leading-7 ${primary ? 'text-white/85' : 'text-ink-soft'}`}>{props.body}</span>
      {/* زر بإطار محفور: ذهبي للبحث، فضي للتسجيل — البطاقة كلها رابط فلا تتغير الوجهة */}
      <span className={`sdg-groove ${primary ? 'sdg-groove--gold' : 'sdg-groove--silver'} relative mt-6 self-start`}>
        {props.cta}
        <ArrowLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-1" aria-hidden />
      </span>
    </Link>
  );
}
