import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, Clock, Hospital, MapPin, MessageCircle, Navigation, Phone, Users } from 'lucide-react';
import RespondButton from '@/components/requests/RespondButton';
import OwnerActions from '@/components/requests/OwnerActions';
import { currentUser } from '@/lib/auth';
import { getStates, stateName } from '@/lib/data';
import { db } from '@/lib/db';
import { C, fromSnap, list, type BloodRequestDoc, type DonorDoc, type ResponseDoc } from '@/lib/models';
import { canDonateTo, directionsUrl, isOpen, REQUEST_STATUS } from '@/lib/requests';
import { formatDate, timeAgo, unitsLabel } from '@/lib/format';
import { formatPhone, whatsappLink } from '@/lib/phone';
import { objectId } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'طلب دم', robots: { index: false } };

export default async function RequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!objectId.safeParse(id).success) notFound();
  const fs = await db();
  const [r, user, states] = await Promise.all([
    fs.collection(C.requests).doc(id).get().then((s) => fromSnap<BloodRequestDoc>(s)),
    currentUser().catch(() => null),
    getStates(true),
  ]);
  if (!r) notFound();
  const isOwner = user?._id === r.requesterUid;
  const isAdmin = user?.role === 'admin';
  // قبل الموافقة (أو عند الرفض) لا يرى الطلب إلا صاحبه والإدارة
  if ((r.status === 'pending' || r.status === 'rejected') && !isOwner && !isAdmin) notFound();

  const place = r.city ? `${stateName(states, r.stateCode)} — ${r.city}` : stateName(states, r.stateCode);
  const open = isOpen(r);
  const status = r.status === 'open' && !open ? 'expired' : r.status;
  const donor = user && !isOwner ? fromSnap<DonorDoc>(await fs.collection(C.donors).doc(user._id).get()) : null;
  const myResponse = donor ? fromSnap<ResponseDoc>(await fs.collection(C.responses).doc(`${id}__${donor._id}`).get()) : null;
  const responders = isOwner || isAdmin
    ? (await list<ResponseDoc>(fs.collection(C.responses).where('requestId', '==', id))).sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
    : [];
  const maps = directionsUrl(r, place);

  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        {sp.created && isOwner && (
          <p role="status" className="rounded-card border border-ok/20 bg-ok-soft p-4 text-[16px] font-semibold leading-7 text-ok">
            وصل طلبك. ستراجعه الإدارة، وبعد الموافقة يصل إشعار للمتبرعين المناسبين وتظهر هنا أسماء وأرقام من يستجيب.
          </p>
        )}

        <article className="card overflow-hidden">
          <header className="flex items-center gap-4 border-b border-line bg-brand-blush/40 p-5">
            <span className="type-chip h-16 min-w-[76px] bg-white text-[24px]">{r.bloodType}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {r.urgency === 'urgent' && open && <span className="badge bg-brand text-white">عاجل</span>}
                <span className={`badge ${open ? 'bg-ok-soft text-ok' : 'bg-mist text-ink'}`}>{REQUEST_STATUS[status]}</span>
              </div>
              <h1 className="mt-1 text-[22px] font-bold leading-snug">
                مطلوب {unitsLabel(r.units)} من دم <span className="ltr">{r.bloodType}</span>
              </h1>
            </div>
          </header>
          <dl className="grid gap-3 p-5 text-[16px]">
            <Row icon={<Hospital size={18} aria-hidden />} label="المكان">{r.facility}{r.facilityAddress ? ` — ${r.facilityAddress}` : ''}</Row>
            <Row icon={<MapPin size={18} aria-hidden />} label="الولاية / المدينة">{place}</Row>
            <Row icon={<Clock size={18} aria-hidden />} label="نُشر">
              {timeAgo(r.createdAt)}
              {open && r.expiresAt ? ` · مفتوح حتى ${formatDate(r.expiresAt)}` : ''}
            </Row>
            {r.note && <Row icon={<MessageCircle size={18} aria-hidden />} label="ملاحظة">{r.note}</Row>}
            <Row icon={<Users size={18} aria-hidden />} label="الاستجابات">{r.responders > 0 ? `${r.responders} متبرع` : 'لا استجابات بعد'}</Row>
          </dl>
          <div className="border-t border-line p-5">
            <a href={maps} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full sm:w-auto">
              <Navigation size={18} aria-hidden />
              الطريق إلى المستشفى
            </a>
          </div>
        </article>

        {/* ── صاحب الطلب: من استجاب وأرقامهم ── */}
        {(isOwner || isAdmin) && (
          <section className="card p-5" aria-labelledby="resp-title">
            <h2 id="resp-title" className="text-[20px] font-bold">من استجاب</h2>
            {r.status === 'pending' && <p className="mt-2 text-ink-soft">الطلب بانتظار مراجعة الإدارة. ستظهر الاستجابات هنا بعد نشره.</p>}
            {r.status === 'rejected' && <p className="mt-2 text-ink-soft">لم تتم الموافقة على هذا الطلب{r.reviewNote ? `: ${r.reviewNote}` : '.'}</p>}
            {r.status !== 'pending' && r.status !== 'rejected' && responders.length === 0 && (
              <p className="mt-2 text-ink-soft">لم يستجب أحد بعد. {r.notified > 0 ? `أُرسل إشعار إلى ${r.notified} متبرع.` : ''}</p>
            )}
            <ul className="mt-3 grid gap-2.5">
              {responders.map((x) => (
                <li key={x._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-3.5">
                  <span>
                    <span className="block font-bold">{x.donorName}</span>
                    <span className="text-[14px] text-ink-soft">
                      <span className="ltr font-semibold">{x.bloodType}</span> · {timeAgo(x.createdAt)}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <a href={`tel:${x.phone}`} className="btn-primary min-h-[44px] px-4 text-[15px]">
                      <Phone size={16} aria-hidden />
                      <span className="ltr">{formatPhone(x.phone)}</span>
                    </a>
                    {x.phone2 && (
                      <a href={`tel:${x.phone2}`} className="btn-secondary min-h-[44px] px-4 text-[15px]">
                        <Phone size={16} aria-hidden />
                        <span className="ltr">{formatPhone(x.phone2)}</span>
                      </a>
                    )}
                    <a
                      href={whatsappLink(x.phone, `السلام عليكم، شكراً لاستجابتك لطلب الدم (${r.bloodType}) في ${r.facility} عبر قطرة حياة.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary min-h-[44px] px-3"
                      aria-label="واتساب"
                    >
                      <MessageCircle size={18} aria-hidden />
                    </a>
                  </span>
                </li>
              ))}
            </ul>
            {isOwner && (r.status === 'pending' || open) && (
              <div className="mt-5 border-t border-line pt-4">
                <OwnerActions requestId={id} />
              </div>
            )}
          </section>
        )}

        {/* ── المتبرع: «أستطيع المساعدة» ── */}
        {!isOwner && open && (
          <section className="card p-5" aria-labelledby="help-title">
            <h2 id="help-title" className="text-[20px] font-bold">هل تستطيع المساعدة؟</h2>
            {!user ? (
              <p className="mt-2 text-ink-soft">
                <Link href={`/login?next=/requests/${id}`} className="font-semibold text-brand underline">سجّل الدخول</Link> كمتبرع لتستجيب لهذا الطلب.
              </p>
            ) : !donor ? (
              <p className="mt-2 text-ink-soft">
                <Link href="/register" className="font-semibold text-brand underline">أكمل تسجيلك كمتبرع</Link> لتستطيع الاستجابة.
              </p>
            ) : !canDonateTo(donor.bloodType, r.bloodType) ? (
              <p className="mt-2 text-ink-soft">
                فصيلة دمك <span className="ltr font-semibold">{donor.bloodType}</span> لا تناسب هذا الطلب. شارك الرابط مع من يستطيع.
              </p>
            ) : myResponse ? (
              <div className="mt-3 grid gap-4">
                <p className="flex gap-2 rounded-2xl bg-ok-soft p-4 text-[16px] leading-7 text-ok">
                  <CheckCircle2 size={22} className="mt-0.5 shrink-0" aria-hidden />
                  شكراً لك. ظهر رقمك لصاحب الطلب وسيتواصل معك. توجّه إلى {r.facility} في {place}، وأخبرهم أنك متبرع لهذا الطلب.
                </p>
                <a href={maps} target="_blank" rel="noopener noreferrer" className="btn-primary min-h-[52px]">
                  <Navigation size={18} aria-hidden />
                  افتح الطريق في الخرائط
                </a>
                <RespondButton requestId={id} responded phone={formatPhone(donor.phone)} />
              </div>
            ) : (
              <div className="mt-3">
                <p className="mb-3 text-[15px] leading-7 text-ink-soft">
                  تأكد أنك بصحة جيدة ومضى وقت كافٍ على آخر تبرع. القرار الطبي النهائي لبنك الدم.
                </p>
                <RespondButton requestId={id} responded={false} phone={formatPhone(donor.phone)} />
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="flex w-24 shrink-0 items-center gap-1.5 text-ink-soft">
        {icon}
        {label}
      </dt>
      <dd className="min-w-0 font-semibold">{children}</dd>
    </div>
  );
}
