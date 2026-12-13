import { Check, X } from 'lucide-react';
import AdminButton from '@/components/admin/AdminButton';
import { db } from '@/lib/db';
import { C, list, type DonationDoc } from '@/lib/models';
import { allDonors, time } from '@/lib/admin-data';
import { DONATION_TYPES, type DonationType } from '@/lib/constants';
import { formatDate } from '@/lib/format';

const TABS = [
  { key: 'pending', label: 'بانتظار التأكيد' },
  { key: 'confirmed', label: 'مؤكدة' },
  { key: 'rejected', label: 'مرفوضة' },
] as const;

/** مراجعة التبرعات المسجّلة: التأكيد يُدخلها في الإحصائيات ولوحة الأكثر تبرعاً */
export default async function AdminDonations({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const status = TABS.some((t) => t.key === sp.status) ? (sp.status as (typeof TABS)[number]['key']) : 'pending';
  const fs = await db();
  const donations = (await list<DonationDoc>(fs.collection(C.donations).where('status', '==', status)))
    .sort((a, b) => (status === 'pending' ? time(a.createdAt) - time(b.createdAt) : time(b.createdAt) - time(a.createdAt)))
    .slice(0, 100);
  const [donors, confirmed] = await Promise.all([
    allDonors(),
    // التبرعات المؤكدة السابقة: تساعد على كشف التسجيل المتقارب جداً
    status === 'pending' ? list<DonationDoc>(fs.collection(C.donations).where('status', '==', 'confirmed')) : Promise.resolve([] as DonationDoc[]),
  ]);
  const history = confirmed.sort((a, b) => time(b.donatedAt) - time(a.donatedAt));
  const byId = new Map(donors.map((d) => [d._id, d]));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2 text-[14px]">
        {TABS.map((t) => (
          <a key={t.key} href={`/admin/donations?status=${t.key}`} className={`rounded-xl px-3 py-1.5 ${status === t.key ? 'bg-ink text-white' : 'bg-mist'}`}>
            {t.label}
          </a>
        ))}
      </div>
      <p className="text-[14px] text-ink-soft">
        التبرعات يسجّلها المتبرعون بأنفسهم. أكّد التبرع فقط إن كان منطقياً (مثلاً: ليس قبل انتهاء فترة الراحة من تبرع سابق).
      </p>
      {donations.length === 0 && <p className="card p-6 text-center text-ink-soft">لا توجد تبرعات في هذا القسم.</p>}
      {donations.map((d) => {
        const id = String(d._id);
        const donor = byId.get(String(d.donorId));
        const prev = history.find((h) => String(h.donorId) === String(d.donorId) && String(h._id) !== id && new Date(h.donatedAt) < new Date(d.donatedAt));
        const gapDays = prev ? Math.round((+new Date(d.donatedAt) - +new Date(prev.donatedAt)) / 86_400_000) : null;
        return (
          <article key={id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">
                {donor ? donor.fullName : 'المتبرع محذوف'}
                {donor && <span className="ltr ms-2 text-[14px] font-semibold text-brand">{donor.bloodType}</span>}
              </p>
              <span className="text-[13px] text-ink-soft">سُجّل {formatDate(d.createdAt)}</span>
            </div>
            <p className="mt-1 text-[14px] text-ink-soft">
              {DONATION_TYPES[d.type as DonationType]} · بتاريخ {formatDate(d.donatedAt)}
              {prev && (
                <span className={gapDays !== null && gapDays < 56 ? ' font-semibold text-brand-deep' : ''}>
                  {' '}· آخر تبرع مؤكد قبله بـ {gapDays} يوماً
                </span>
              )}
            </p>
            {status === 'pending' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <AdminButton url={`/api/admin/donations/${id}`} body={{ status: 'confirmed' }} label="تأكيد التبرع" tone="ok" icon={<Check size={14} aria-hidden />} />
                <AdminButton url={`/api/admin/donations/${id}`} body={{ status: 'rejected' }} label="رفض" tone="danger" icon={<X size={14} aria-hidden />} />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
