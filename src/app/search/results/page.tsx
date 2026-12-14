import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Expand, HeartHandshake, MapPinned } from 'lucide-react';
import DonorCard from '@/components/DonorCard';
import { getActiveBloodTypes, getStates, stateName } from '@/lib/data';
import { searchDonors } from '@/lib/search';
import { clampRing, computeRings, MAX_RING } from '@/lib/rings';
import { validGeo } from '@/lib/geo';
import { isLocalityOf } from '@/lib/localities';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'نتائج البحث', robots: { index: false } };

const RING_STEPS = ['ولايتك', 'المجاورة', 'الأبعد', 'كل السودان'];

type SP = Promise<{ state?: string; type?: string; ring?: string; lat?: string; lng?: string; area?: string }>;

export default async function ResultsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [states, bloodTypes] = await Promise.all([getStates(), getActiveBloodTypes()]);
  const origin = String(sp.state ?? '').toUpperCase();
  const type = String(sp.type ?? '');
  if (!states.some((s) => s.code === origin) || !bloodTypes.includes(type)) redirect('/search');

  const ring = clampRing(sp.ring);
  const near = sp.lat && sp.lng ? validGeo(sp.lat, sp.lng) : null;
  // المحلية تُقبل فقط إن كانت من محليات الولاية المختارة
  const area = sp.area && isLocalityOf(origin, sp.area) ? sp.area : '';
  const { donors, available } = await searchDonors({ states, origin, bloodType: type, ring, near, area });
  const stateLabel = stateName(states, origin);
  const originName = area ? `${stateLabel} — ${area}` : stateLabel;

  const rings = computeRings(states, origin);
  const nextRing = ring + 1;
  const nextStates = [...rings.entries()].filter(([, r]) => r === nextRing).map(([c]) => stateName(states, c));
  const expandHref = `/search/results?state=${origin}&type=${encodeURIComponent(type)}&ring=${nextRing}${area ? `&area=${encodeURIComponent(area)}` : ''}${near ? `&lat=${near.lat}&lng=${near.lng}` : ''}`;
  const availableDonors = donors.filter((d) => d.status === 'available');
  const restingDonors = donors.filter((d) => d.status !== 'available');

  return (
    <div className="container-qh py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <Link href={`/search`} className="inline-flex items-center gap-1.5 text-[15px] text-ink-soft hover:text-ink">
          <ArrowRight size={16} aria-hidden />
          تعديل البحث
        </Link>

        <header className="mt-4 flex items-center gap-4">
          <span className="type-chip h-14 min-w-[64px] text-[22px]">{type}</span>
          <div>
            <h1 className="text-[24px] font-bold leading-tight">
              {available > 0 ? `${available} متبرع متاح` : 'نبحث معك عن فرصة جديدة للحياة'}
            </h1>
            <p className="mt-1 text-[15px] text-ink-soft">
              فصيلة <span className="ltr font-semibold">{type}</span> · قرب {originName}
            </p>
            {near && <p className="mt-1 text-[13px] font-semibold text-nile">مرتّبون من الأقرب إلى المريض</p>}
          </div>
        </header>

        {/* مؤشر نطاق البحث */}
        <ol className="mt-6 grid grid-cols-4 gap-1.5" aria-label="نطاق البحث">
          {RING_STEPS.map((label, i) => {
            const active = i + 1 <= ring;
            return (
              <li key={label} className="text-center">
                <span className={`block h-1.5 rounded-full ${active ? 'bg-brand' : 'bg-line'}`} />
                <span className={`mt-1.5 block text-[12px] ${i + 1 === ring ? 'font-bold text-ink' : 'text-ink-soft'}`}>{label}</span>
              </li>
            );
          })}
        </ol>

        {availableDonors.length > 0 ? (
          <section className="mt-6 grid gap-3" aria-label="متبرعون متاحون">
            {availableDonors.map((d, i) => (
              <div key={d.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                <DonorCard donor={d} neededIn={originName} />
              </div>
            ))}
          </section>
        ) : (
          <section className="card mt-6 p-6 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-blush text-brand">
              <MapPinned size={26} aria-hidden />
            </span>
            <h2 className="mt-4 text-[20px] font-bold">
              {ring < MAX_RING ? 'لنوسّع الدائرة معاً' : 'لا يوجد متبرع متاح بهذه الفصيلة الآن'}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-[15px] leading-7 text-ink-soft">
              {ring < MAX_RING
                ? `لا يوجد متبرع متاح بفصيلة ${type} في هذا النطاق حالياً. يمكنك البحث في ${nextStates.length} ${nextRing === MAX_RING ? 'ولاية إضافية في كل السودان' : 'ولايات قريبة'}.`
                : 'تواصل مع أقرب بنك دم أو مستشفى، فلديهم مخزون وطرق تواصل مع متبرعين آخرين. وشارك رابط المنصة ليسجّل مزيد من المتبرعين.'}
            </p>
            {ring < MAX_RING && nextStates.length > 0 && (
              <>
                <p className="mx-auto mt-3 max-w-md text-[13px] leading-6 text-ink-soft">{nextStates.join('، ')}</p>
                <Link href={expandHref} className="btn-primary mt-5">
                  <Expand size={18} aria-hidden />
                  {nextRing === MAX_RING ? 'ابحث في كل ولايات السودان' : nextRing === 2 ? 'ابحث في الولايات المجاورة' : 'ابحث في الولايات الأبعد'}
                </Link>
              </>
            )}
          </section>
        )}

        {availableDonors.length > 0 && ring < MAX_RING && nextStates.length > 0 && (
          <div className="mt-5 text-center">
            <Link href={expandHref} className="btn-ghost text-[15px]">
              <Expand size={16} aria-hidden />
              عرض متبرعين من {nextRing === MAX_RING ? 'كل السودان' : nextRing === 2 ? 'الولايات المجاورة' : 'الولايات الأبعد'} أيضاً
            </Link>
          </div>
        )}

        {restingDonors.length > 0 && (
          <details className="mt-8 rounded-card border border-line bg-white p-4">
            <summary className="cursor-pointer text-[15px] font-semibold text-ink-soft">
              {restingDonors.length} متبرعين في فترة راحة بعد التبرع
            </summary>
            <div className="mt-4 grid gap-3">
              {restingDonors.map((d) => (
                <DonorCard key={d.id} donor={d} neededIn={originName} />
              ))}
            </div>
          </details>
        )}

        <aside className="mt-10 flex items-start gap-3 rounded-card bg-nile-soft p-5 text-[15px] leading-7 text-ink">
          <HeartHandshake size={22} className="mt-1 shrink-0 text-nile" aria-hidden />
          <p>
            اضغط «إظهار بيانات التواصل والرسالة» عند المتبرع، وستجد رسالة كاملة بتفاصيل الحالة جاهزة لواتساب أو البريد. التبرع يتم دائماً داخل منشأة صحية، ولا يحق لأي طرف طلب مقابل مادي.
          </p>
        </aside>
      </div>
    </div>
  );
}
