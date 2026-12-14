import Link from 'next/link';
import { Check, ExternalLink, X } from 'lucide-react';
import AdminButton from '@/components/admin/AdminButton';
import { db } from '@/lib/db';
import { getStates, stateName } from '@/lib/data';
import { allUsers, time } from '@/lib/admin-data';
import { C, list, type BloodRequestDoc } from '@/lib/models';
import { REQUEST_STATUS, URGENCY } from '@/lib/requests';
import { formatDate, unitsLabel } from '@/lib/format';
import { pushEnabled } from '@/lib/push';

const TABS = [
  { key: 'pending', label: 'بانتظار المراجعة' },
  { key: 'open', label: 'منشورة' },
  { key: 'closed', label: 'مغلقة' },
] as const;

/** مراجعة طلبات الدم: الموافقة تنشر الطلب 72 ساعة وترسل الإشعارات للمتبرعين المطابقين */
export default async function AdminRequests({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.some((t) => t.key === sp.status) ? (sp.status as (typeof TABS)[number]['key']) : 'pending';
  const fs = await db();
  const all = await list<BloodRequestDoc>(fs.collection(C.requests).where('status', 'in', tab === 'closed' ? ['rejected', 'fulfilled', 'cancelled', 'expired'] : [tab]));
  const rows = all.sort((a, b) => (tab === 'pending' ? time(a.createdAt) - time(b.createdAt) : time(b.createdAt) - time(a.createdAt))).slice(0, 100);
  const [states, users] = await Promise.all([getStates(true), allUsers()]);
  const emails = new Map(users.map((u) => [u._id, u.email]));

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2 text-[14px]">
        {TABS.map((t) => (
          <a key={t.key} href={`/admin/requests?status=${t.key}`} className={`rounded-xl px-3 py-1.5 ${tab === t.key ? 'bg-ink text-white' : 'bg-mist'}`}>
            {t.label}
          </a>
        ))}
      </div>
      <p className="text-[14px] text-ink-soft">
        وافق فقط على الطلبات الواضحة (مستشفى أو بنك دم حقيقي). الموافقة ترسل إشعاراً لكل متبرع متاح بنفس الفصيلة في الولاية فعّل الإشعارات.
        {!pushEnabled() && <b className="text-brand-deep"> مفاتيح الإشعارات غير مضبوطة في Vercel، فلن تُرسل إشعارات حالياً.</b>}
      </p>
      {rows.length === 0 && <p className="card p-6 text-center text-ink-soft">لا توجد طلبات في هذا القسم.</p>}
      {rows.map((r) => (
        <article key={r._id} className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-bold">
              <span className="ltr me-2 text-brand">{r.bloodType}</span>
              {unitsLabel(r.units)} · {r.facility}
            </p>
            <span className="text-[13px] text-ink-soft">{formatDate(r.createdAt)}</span>
          </div>
          <p className="mt-1 text-[14px] text-ink-soft">
            {stateName(states, r.stateCode)} · {URGENCY[r.urgency]} · {REQUEST_STATUS[r.status]}
            {r.facilityAddress && ` · ${r.facilityAddress}`}
          </p>
          {r.note && <p className="mt-1 text-[14px]">ملاحظة: {r.note}</p>}
          <p className="mt-1 text-[13px] text-ink-soft">
            صاحب الطلب: {r.requesterName || '—'} <span className="ltr">{emails.get(r.requesterUid) ?? ''}</span>
            {r.status !== 'pending' && ` · إشعارات: ${r.notified} · استجابات: ${r.responders}`}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {r.status === 'pending' && (
              <>
                <AdminButton url={`/api/admin/requests/${r._id}`} body={{ action: 'approve' }} label="موافقة ونشر" tone="ok" icon={<Check size={14} aria-hidden />} />
                <AdminButton url={`/api/admin/requests/${r._id}`} body={{ action: 'reject' }} label="رفض" tone="danger" confirm="رفض هذا الطلب؟" icon={<X size={14} aria-hidden />} />
              </>
            )}
            <Link href={`/requests/${r._id}`} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-line px-3 text-[13px] font-semibold hover:bg-mist">
              <ExternalLink size={14} aria-hidden />
              صفحة الطلب
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
