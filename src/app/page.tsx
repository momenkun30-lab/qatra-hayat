import Link from 'next/link';
import { ArrowLeft, HandHeart, Lock, PhoneCall, Search, ShieldCheck, UserPlus } from 'lucide-react';
import IntroGate from '@/components/IntroGate';
import SdGenesisCredit from '@/components/SdGenesisCredit';
import DropMark from '@/components/DropMark';
import QuoteCard from '@/components/QuoteCard';
import ArteryTitle from '@/components/ArteryTitle';
import ExpandableAbout from '@/components/ExpandableAbout';
import { pickQuote } from '@/lib/data';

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
  const [introQuote, homeQuote] = await Promise.all([pickQuote('intro'), pickQuote('home')]);

  return (
    <>
      <IntroGate quote={introQuote?.text ?? 'قد تكون قطرة دم منك بداية حياة جديدة.'} />

      {/* ── القسم الرئيسي: عنوان الشريان النابض + الخياران ───────────── */}
      <section className="qh-hero">
        <div className="container-qh relative pb-14 pt-12 sm:pb-20 sm:pt-16">
          <ArteryTitle />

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
          <div className="mt-9 flex justify-center">
            <SdGenesisCredit variant="inline" tone="light" />
          </div>
        </div>
      </section>

      {/* ── النص التعريفي (مختصر + إظهار المزيد) ──────────────────── */}
      <section className="container-qh -mt-6 sm:-mt-8">
        <div className="relative mx-auto max-w-2xl">
          <ExpandableAbout lead={ABOUT_LEAD} rest={ABOUT_REST} />
        </div>
      </section>

      {/* ── نص ملهم ───────────────────────────────── */}
      <section className="container-qh mt-12">
        <div className="mx-auto max-w-2xl">
          <QuoteCard quote={homeQuote} />
        </div>
      </section>

      {/* ── كيف تعمل ──────────────────────────────── */}
      <section className="container-qh mt-16" aria-labelledby="how">
        <h2 id="how" className="text-center text-[26px] font-bold">كيف تعمل قطرة حياة</h2>
        <ol className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3">
          <Step n="1" icon={<UserPlus size={22} aria-hidden />} title="المتبرعون يسجّلون" body="بالاسم والفصيلة والولاية ورقم الهاتف، بموافقتهم الصريحة." />
          <Step n="2" icon={<Search size={22} aria-hidden />} title="أنت تبحث" body="في ولايتك أولاً، ثم تختار بنفسك توسيع البحث للولايات المجاورة." />
          <Step n="3" icon={<PhoneCall size={22} aria-hidden />} title="تتواصلان مباشرة" body="اتصال أو واتساب، ثم يتم التبرع داخل المستشفى أو بنك الدم." />
        </ol>
      </section>

      {/* ── الثقة ─────────────────────────────────── */}
      <section className="container-qh mt-16">
        <div className="card mx-auto grid max-w-4xl gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
          <DropMark size={64} sunClassName="qh-sun-loop" className="mx-auto sm:mx-0" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Trust icon={<Lock size={18} aria-hidden />} title="بياناتك تحت سيطرتك">
              لا يظهر رقم المتبرع إلا بموافقته، ويمكنه إخفاء نفسه أو حذف حسابه في أي وقت.
            </Trust>
            <Trust icon={<ShieldCheck size={18} aria-hidden />} title="سلامة المتبرع أولاً">
              بعد كل تبرع يختفي المتبرع تلقائياً حتى تنتهي فترة الراحة الطبية.
            </Trust>
          </div>
        </div>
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
      <span className={`relative mt-6 inline-flex items-center gap-2 text-[16px] font-semibold ${primary ? 'text-white' : 'text-brand'}`}>
        {props.cta}
        <ArrowLeft size={18} className="transition-transform duration-200 group-hover:-translate-x-1" aria-hidden />
      </span>
    </Link>
  );
}

function Step({ n, icon, title, body }: { n: string; icon: React.ReactNode; title: string; body: string }) {
  return (
    <li className="card relative p-6">
      <span className="absolute end-5 top-5 text-[40px] font-bold leading-none text-mist">{n}</span>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blush text-brand">{icon}</span>
      <h3 className="mt-4 text-[18px] font-bold">{title}</h3>
      <p className="mt-1.5 text-[15px] leading-7 text-ink-soft">{body}</p>
    </li>
  );
}

function Trust({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-[16px] font-bold">
        <span className="text-nile">{icon}</span>
        {title}
      </p>
      <p className="mt-1.5 text-[15px] leading-7 text-ink-soft">{children}</p>
    </div>
  );
}
