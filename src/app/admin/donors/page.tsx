import Link from 'next/link';
import { Ban, RotateCcw, Trash2 } from 'lucide-react';
import AdminButton from '@/components/admin/AdminButton';
import { db } from '@/lib/db';
import { Donor, type DonorDoc } from '@/lib/models';
import { getStates } from '@/lib/data';
import { BLOOD_TYPES } from '@/lib/constants';
import { availabilityOf } from '@/lib/deferral';
import { formatDate } from '@/lib/format';
import { formatPhone, normalizeSudanPhone } from '@/lib/phone';

const PAGE = 30;
type SP = Promise<{ q?: string; state?: string; type?: string; status?: string; page?: string }>;

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default async function AdminDonors({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  await db();
  const states = await getStates(true);
  const page = Math.max(1, Number(sp.page) || 1);
  const now = new Date();

  const filter: Record<string, unknown> = {};
  const q = (sp.q ?? '').trim().slice(0, 60);
  if (q) {
    const phone = normalizeSudanPhone(q);
    filter.$or = phone ? [{ phone }] : [{ fullName: { $regex: escapeRegex(q), $options: 'i' } }, { city: { $regex: escapeRegex(q), $options: 'i' } }];
  }
  if (sp.state && states.some((s) => s.code === sp.state)) filter.stateCode = sp.state;
  if (sp.type && (BLOOD_TYPES as readonly string[]).includes(sp.type)) filter.bloodType = sp.type;
  if (sp.status === 'suspended') filter.suspended = true;
  if (sp.status === 'hidden') filter.visible = false;
  if (sp.status === 'resting') filter.unavailableUntil = { $gt: now };

  const [rows, count] = await Promise.all([
    Donor.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean<DonorDoc[]>(),
    Donor.countDocuments(filter),
  ]);
  const names = new Map(states.map((s) => [s.code, s.nameAr]));
  const pages = Math.max(1, Math.ceil(count / PAGE));
  const qs = (p: number) => {
    const u = new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.state ? { state: sp.state } : {}), ...(sp.type ? { type: sp.type } : {}), ...(sp.status ? { status: sp.status } : {}), page: String(p) });
    return `/admin/donors?${u.toString()}`;
  };

  return (
    <div className="grid gap-5">
      <form className="card grid gap-3 p-4 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]" method="get">
        <input name="q" defaultValue={sp.q} placeholder="اسم أو رقم أو مدينة" className="field min-h-[44px]" />
        <select name="state" defaultValue={sp.state ?? ''} className="field min-h-[44px]">
          <option value="">كل الولايات</option>
          {states.map((s) => <option key={s.code} value={s.code}>{s.nameAr}</option>)}
        </select>
        <select name="type" defaultValue={sp.type ?? ''} className="field min-h-[44px]">
          <option value="">كل الفصائل</option>
          {BLOOD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ''} className="field min-h-[44px]">
          <option value="">كل الحالات</option>
          <option value="resting">في فترة راحة</option>
          <option value="hidden">مخفيون</option>
          <option value="suspended">موقوفون</option>
        </select>
        <button className="btn-primary min-h-[44px]">بحث</button>
      </form>

      <p className="text-[14px] text-ink-soft">{count} متبرع</p>

      <div className="grid gap-3">
        {rows.map((d) => {
          const st = availabilityOf({ unavailableUntil: d.unavailableUntil, awaitingConfirm: d.awaitingConfirm }, now);
          const id = String(d._id);
          return (
            <article key={id} className="card flex flex-wrap items-start justify-between gap-4 p-4">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-bold">
                  <span className="type-chip h-8 min-w-[44px] text-[14px]">{d.bloodType}</span>
                  {d.fullName}
                  {d.suspended && <span className="badge bg-brand-blush text-brand-deep">موقوف{d.suspendedReason === 'reports' ? ' (بلاغات)' : ''}</span>}
                  {!d.visible && <span className="badge bg-mist text-ink-soft">مخفي</span>}
                  {st === 'resting' && <span className="badge bg-wait-soft text-wait">راحة حتى {formatDate(d.unavailableUntil)}</span>}
                  {st === 'awaiting' && <span className="badge bg-wait-soft text-wait">بانتظار التأكيد</span>}
                </p>
                <p className="mt-1 text-[14px] text-ink-soft">
                  <span className="ltr">{formatPhone(d.phone)}</span> · {names.get(d.stateCode) ?? d.stateCode} · {d.city} · سُجّل {formatDate((d as unknown as { createdAt: Date }).createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {d.suspended ? (
                  <AdminButton url={`/api/admin/donors/${id}`} body={{ suspended: false }} label="إعادة تفعيل" tone="ok" icon={<RotateCcw size={14} aria-hidden />} />
                ) : (
                  <AdminButton url={`/api/admin/donors/${id}`} body={{ suspended: true }} label="إيقاف" icon={<Ban size={14} aria-hidden />} />
                )}
                <AdminButton url={`/api/admin/donors/${id}`} method="DELETE" label="حذف" tone="danger" confirm={`حذف ${d.fullName} نهائياً؟`} icon={<Trash2 size={14} aria-hidden />} />
              </div>
            </article>
          );
        })}
        {rows.length === 0 && <p className="card p-6 text-center text-ink-soft">لا توجد نتائج.</p>}
      </div>

      {pages > 1 && (
        <nav className="flex items-center justify-center gap-3 text-[14px]" aria-label="الصفحات">
          {page > 1 && <Link href={qs(page - 1)} className="btn-secondary min-h-[40px]">السابق</Link>}
          <span>صفحة {page} من {pages}</span>
          {page < pages && <Link href={qs(page + 1)} className="btn-secondary min-h-[40px]">التالي</Link>}
        </nav>
      )}
    </div>
  );
}
