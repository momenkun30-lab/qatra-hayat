import Link from 'next/link';
import { Clock, Hospital, MapPin, Users } from 'lucide-react';
import type { BloodRequestDoc } from '@/lib/models';
import { REQUEST_STATUS } from '@/lib/requests';
import { timeAgo, unitsLabel } from '@/lib/format';

/** بطاقة طلب دم في القوائم */
export default function RequestCard({ r, stateName, showStatus = false }: { r: BloodRequestDoc; stateName: string; showStatus?: boolean }) {
  return (
    <Link href={`/requests/${r._id}`} className="card flex gap-4 p-4 transition-all hover:-translate-y-0.5 hover:border-brand/30 sm:p-5">
      <span className="type-chip h-14 min-w-[64px] text-[20px]">{r.bloodType}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          {r.urgency === 'urgent' && r.status === 'open' && <span className="badge bg-brand text-white">عاجل</span>}
          {showStatus && <span className="badge bg-mist text-ink">{REQUEST_STATUS[r.status]}</span>}
          <span className="text-[15px] font-bold">{unitsLabel(r.units)}</span>
        </span>
        <span className="mt-1.5 flex items-center gap-1.5 text-[15px] text-ink">
          <Hospital size={16} className="shrink-0 text-ink-soft" aria-hidden />
          <span className="truncate">{r.facility}</span>
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-soft">
          <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden />{r.city ? `${stateName} — ${r.city}` : stateName}</span>
          <span className="inline-flex items-center gap-1"><Clock size={14} aria-hidden />{timeAgo(r.createdAt)}</span>
          {r.status === 'open' && (
            <span className="inline-flex items-center gap-1"><Users size={14} aria-hidden />{r.responders > 0 ? `${r.responders} استجابوا` : 'لا استجابات بعد'}</span>
          )}
        </span>
      </span>
    </Link>
  );
}
