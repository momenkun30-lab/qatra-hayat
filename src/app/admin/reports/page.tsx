import { Ban, Check, X } from 'lucide-react';
import AdminButton from '@/components/admin/AdminButton';
import { db } from '@/lib/db';
import { C, list, type ReportDoc } from '@/lib/models';
import { allDonors, time } from '@/lib/admin-data';
import { REPORT_REASONS, type ReportReason } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { formatPhone } from '@/lib/phone';

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const statuses = sp.status === 'closed' ? ['resolved', 'dismissed'] : ['open'];
  const fs = await db();
  const reports = (await list<ReportDoc>(fs.collection(C.reports).where('status', 'in', statuses)))
    .sort((a, b) => time(b.createdAt) - time(a.createdAt))
    .slice(0, 100);
  const donors = new Map((await allDonors()).map((d) => [d._id, d]));

  return (
    <div className="grid gap-4">
      <div className="flex gap-2 text-[14px]">
        <a href="/admin/reports" className={`rounded-xl px-3 py-1.5 ${sp.status !== 'closed' ? 'bg-ink text-white' : 'bg-mist'}`}>مفتوحة</a>
        <a href="/admin/reports?status=closed" className={`rounded-xl px-3 py-1.5 ${sp.status === 'closed' ? 'bg-ink text-white' : 'bg-mist'}`}>مغلقة</a>
      </div>
      {reports.length === 0 && <p className="card p-6 text-center text-ink-soft">لا توجد بلاغات.</p>}
      {reports.map((r) => {
        const d = donors.get(String(r.donorId));
        const id = String(r._id);
        return (
          <article key={id} className="card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">{REPORT_REASONS[r.reason as ReportReason]}</p>
              <span className="text-[13px] text-ink-soft">{formatDate(r.createdAt)}</span>
            </div>
            {r.note && <p className="mt-1 rounded-xl bg-mist px-3 py-2 text-[14px]">{r.note}</p>}
            <p className="mt-2 text-[14px] text-ink-soft">
              {d ? (
                <>
                  {d.fullName} · <span className="ltr">{d.bloodType}</span> · <span className="ltr">{formatPhone(d.phone)}</span>
                  {d.suspended && <span className="badge ms-2 bg-brand-blush text-brand-deep">موقوف</span>}
                </>
              ) : (
                'المتبرع محذوف'
              )}
            </p>
            {r.status === 'open' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <AdminButton url={`/api/admin/reports/${id}`} body={{ status: 'resolved', suspendDonor: true }} label="صحيح — إيقاف المتبرع" tone="danger" icon={<Ban size={14} aria-hidden />} />
                <AdminButton url={`/api/admin/reports/${id}`} body={{ status: 'resolved' }} label="تمت المعالجة" tone="ok" icon={<Check size={14} aria-hidden />} />
                <AdminButton url={`/api/admin/reports/${id}`} body={{ status: 'dismissed', reinstate: true }} label="رفض البلاغ وإعادة التفعيل" icon={<X size={14} aria-hidden />} />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
