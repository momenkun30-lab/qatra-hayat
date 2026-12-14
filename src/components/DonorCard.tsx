import { CalendarClock, CheckCircle2, MapPin, Navigation } from 'lucide-react';
import type { PublicDonor } from '@/lib/search';
import { formatShortDate } from '@/lib/format';
import RevealPhone from './RevealPhone';
import ReportButton from './ReportButton';

const RING_LABEL = ['', '', 'ولاية مجاورة', 'ولاية أبعد', 'ولاية بعيدة'];

export default function DonorCard({ donor, neededIn, city }: { donor: PublicDonor; neededIn: string; city?: string }) {
  const available = donor.status === 'available';
  return (
    <article className="card p-5 transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-start gap-4">
        <span className="type-chip shrink-0" aria-label={`فصيلة ${donor.bloodType}`}>
          {donor.bloodType}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="text-[18px] font-bold">{donor.displayName}</h3>
            {available ? (
              <span className="badge bg-ok-soft text-ok">
                <CheckCircle2 size={14} aria-hidden />
                متاح الآن
              </span>
            ) : (
              <span className="badge bg-wait-soft text-wait">
                <CalendarClock size={14} aria-hidden />
                {donor.availableFrom ? `متاح من ${formatShortDate(donor.availableFrom)}` : 'غير متاح مؤقتاً'}
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[15px] text-ink-soft">
            <MapPin size={15} aria-hidden />
            {donor.stateName} · {donor.city}
            {donor.ring > 1 && <span className="text-[13px]">({RING_LABEL[donor.ring]})</span>}
          </p>
          {donor.distance && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-nile-soft px-2.5 py-1 text-[13px] font-semibold text-nile">
              <Navigation size={13} aria-hidden />
              {donor.distance}
            </p>
          )}
        </div>
      </div>

      {available ? (
        <div className="mt-4">
          <RevealPhone donorId={donor.id} bloodType={donor.bloodType} neededIn={neededIn} city={city} />
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-mist px-4 py-3 text-[14px] leading-6 text-ink-soft">
          هذا المتبرع في فترة راحة بعد تبرع سابق حفاظاً على صحته، لذلك لا نعرض بيانات تواصله الآن.
        </p>
      )}

      <div className="mt-3 flex justify-end">
        <ReportButton donorId={donor.id} />
      </div>
    </article>
  );
}
