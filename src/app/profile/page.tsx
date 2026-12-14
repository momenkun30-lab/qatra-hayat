import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AlertTriangle, CalendarClock, CheckCircle2, EyeOff, Pencil, PartyPopper } from 'lucide-react';
import QuoteCard from '@/components/QuoteCard';
import PushToggle from '@/components/requests/PushToggle';
import { ConfirmReady, DeleteAccount, LogDonation, SignOutButton, VisibilityToggle } from '@/components/ProfileActions';
import { currentUser } from '@/lib/auth';
import { getStates, pickQuote, stateName } from '@/lib/data';
import { db } from '@/lib/db';
import { C, fromSnap, type DonorDoc } from '@/lib/models';
import { availabilityOf, daysUntil } from '@/lib/deferral';
import { formatDate, toInputDate } from '@/lib/format';
import { formatPhone, publicDisplayName } from '@/lib/phone';
import { DONATION_TYPES, type DonationType } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'ملفي', robots: { index: false } };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string; saved?: string }> }) {
  const sp = await searchParams;
  const user = await currentUser();
  if (!user) redirect('/login?next=/profile');
  const donor = fromSnap<DonorDoc>(await (await db()).collection(C.donors).doc(user._id).get());
  if (!donor) redirect('/register');

  const [states, welcomeQuote] = await Promise.all([getStates(true), sp.welcome ? pickQuote('register_done') : Promise.resolve(null)]);
  const status = availabilityOf({ unavailableUntil: donor.unavailableUntil, awaitingConfirm: donor.awaitingConfirm });
  const today = toInputDate(new Date());
  const place = `${stateName(states, donor.stateCode)} · ${donor.city}`;

  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        {sp.welcome && (
          <section className="animate-fade-up overflow-hidden rounded-card border border-ok/20 bg-ok-soft p-6 text-center">
            <PartyPopper size={30} className="mx-auto text-ok" aria-hidden />
            <h1 className="mt-3 text-[24px] font-bold">أصبحت الآن جزءاً من شبكة قطرة حياة</h1>
            <p className="mt-1 text-ink-soft">شكراً لك. قد يتصل بك شخص يحتاجك، فكن قريباً من هاتفك.</p>
            {welcomeQuote && (
              <div className="mt-4">
                <QuoteCard quote={welcomeQuote} tone="plain" />
              </div>
            )}
          </section>
        )}
        {sp.saved && <p role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-[15px] font-semibold text-ok">تم حفظ التعديلات.</p>}

        {/* ── الحالة ─────────────────────────────── */}
        <section className="card p-6" aria-labelledby="status-title">
          <h2 id="status-title" className="sr-only">حالتك</h2>
          {donor.suspended ? (
            <StatusBlock tone="danger" icon={<AlertTriangle size={24} aria-hidden />} title="بطاقتك موقوفة مؤقتاً للمراجعة">
              وصلتنا بلاغات عن بياناتك. راجع رقمك وولايتك، ثم{' '}
              <Link href="/contact" className="font-semibold text-brand underline">تواصل معنا</Link> لإعادة تفعيلها.
            </StatusBlock>
          ) : !donor.visible ? (
            <StatusBlock tone="muted" icon={<EyeOff size={24} aria-hidden />} title="أنت مخفي من البحث">
              لن يظهر اسمك أو رقمك لأحد حتى تعيد إظهار نفسك.
            </StatusBlock>
          ) : status === 'resting' && donor.unavailableUntil ? (
            <StatusBlock tone="wait" icon={<CalendarClock size={24} aria-hidden />} title={`فترة راحة — ${daysUntil(donor.unavailableUntil)} يوماً متبقياً`}>
              تعود متاحاً بعد {formatDate(donor.unavailableUntil)}. سنذكّرك عندها لتؤكد أنك بصحة جيدة.
            </StatusBlock>
          ) : status === 'awaiting' ? (
            <StatusBlock tone="ok" icon={<CheckCircle2 size={24} aria-hidden />} title="انتهت فترة الراحة">
              إن كنت بصحة جيدة ولم يطلب منك الطبيب الانتظار أكثر، أكّد جاهزيتك لتظهر للباحثين.
              <div className="mt-4">
                <ConfirmReady />
              </div>
            </StatusBlock>
          ) : (
            <StatusBlock tone="ok" icon={<CheckCircle2 size={24} aria-hidden />} title="أنت متاح للتبرع الآن">
              تظهر للباحثين عن فصيلة <span className="ltr font-semibold">{donor.bloodType}</span> في {stateName(states, donor.stateCode)} وما حولها.
            </StatusBlock>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {!donor.suspended && status === 'available' && <LogDonation today={today} />}
            {!donor.suspended && <VisibilityToggle visible={donor.visible} />}
          </div>
        </section>

        {/* ── إشعارات طلبات الدم ── */}
        {process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && !donor.suspended && <PushToggle publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY} />}

        {/* ── البيانات ───────────────────────────── */}
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[19px] font-bold">بياناتي</h2>
            <Link href="/profile/edit" className="btn-ghost min-h-[40px] text-[15px]">
              <Pencil size={16} aria-hidden />
              تعديل
            </Link>
          </div>
          <dl className="mt-4 grid gap-x-6 gap-y-4 text-[15px] sm:grid-cols-2">
            <Row label="الاسم">{donor.fullName}</Row>
            <Row label="فصيلة الدم"><span className="type-chip h-8 min-w-[44px] text-[15px]">{donor.bloodType}</span></Row>
            <Row label="رقما التواصل">
              <span className="ltr block">{formatPhone(donor.phone)}</span>
              {donor.phone2 ? <span className="ltr block">{formatPhone(donor.phone2)}</span> : <span className="text-wait">أضف رقماً ثانياً من «تعديل»</span>}
            </Row>
            <Row label="البريد الإلكتروني">{donor.email ? <span className="ltr">{donor.email}</span> : <span className="text-wait">أضف بريدك من «تعديل»</span>}</Row>
            <Row label="العمر">
              {donor.age ? `${donor.age + Math.max(0, Math.floor((Date.now() - +new Date(donor.ageAt ?? Date.now())) / (365.25 * 864e5)))} سنة` : <span className="text-wait">أضف عمرك من «تعديل»</span>}
            </Row>
            <Row label="تحديث الموقع التلقائي">
              {donor.locationConsent ? (donor.geoAt ? `مفعّل · آخر تحديث ${formatDate(donor.geoAt)}` : 'مفعّل · بانتظار إذن الموقع') : 'غير مفعّل'}
            </Row>
            <Row label="المكان">{place}</Row>
            <Row label="آخر تبرع">
              {donor.lastDonationAt
                ? `${formatDate(donor.lastDonationAt)} (${DONATION_TYPES[donor.lastDonationType as DonationType] ?? ''})`
                : 'لم تسجّل تبرعاً بعد'}
            </Row>
            <Row label="الاسم الظاهر للباحثين">{publicDisplayName(donor.fullName)}</Row>
          </dl>
        </section>

        <section className="flex flex-wrap items-start justify-between gap-3 rounded-card bg-mist p-4">
          <SignOutButton />
          <DeleteAccount />
        </section>
      </div>
    </div>
  );
}

function StatusBlock({ tone, icon, title, children }: { tone: 'ok' | 'wait' | 'muted' | 'danger'; icon: React.ReactNode; title: string; children: React.ReactNode }) {
  const tones = {
    ok: 'bg-ok-soft text-ok',
    wait: 'bg-wait-soft text-wait',
    muted: 'bg-mist text-ink-soft',
    danger: 'bg-brand-blush text-brand-deep',
  } as const;
  return (
    <div className="flex gap-4">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tones[tone]}`}>{icon}</span>
      <div className="flex-1">
        <p className="text-[19px] font-bold leading-8">{title}</p>
        <div className="mt-1 text-[15px] leading-7 text-ink-soft">{children}</div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-[13px] text-ink-soft">{label}</dt>
      <dd className="mt-0.5 font-semibold">{children}</dd>
    </div>
  );
}
