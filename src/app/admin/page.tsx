import Link from 'next/link';
import { db } from '@/lib/db';
import { C, list, type AuditDoc } from '@/lib/models';
import { allDonors, countBy, isAvailableNow, time } from '@/lib/admin-data';
import { getStates } from '@/lib/data';
import { BLOOD_TYPES } from '@/lib/constants';
import { formatDate } from '@/lib/format';

export default async function AdminHome() {
  const fs = await db();
  const now = new Date();
  const weekAgo = now.getTime() - 7 * 24 * 3600 * 1000;
  const [donors, usersCount, openReports, audit, states] = await Promise.all([
    allDonors(),
    fs.collection(C.users).count().get(),
    fs.collection(C.reports).where('status', '==', 'open').count().get(),
    list<AuditDoc>(fs.collection(C.audit).orderBy('createdAt', 'desc').limit(8)),
    getStates(true),
  ]);
  const total = donors.length;
  const available = donors.filter((d) => isAvailableNow(d, now)).length;
  const resting = donors.filter((d) => time(d.unavailableUntil) > now.getTime()).length;
  const hidden = donors.filter((d) => !d.visible).length;
  const suspended = donors.filter((d) => d.suspended).length;
  const users = usersCount.data().count;
  const openReportsCount = openReports.data().count;
  const newThisWeek = donors.filter((d) => time(d.createdAt) >= weekAgo).length;
  const byState = [...countBy(donors, (d) => d.stateCode)].map(([_id, n]) => ({ _id, n })).sort((a, b) => b.n - a.n);
  const byType = [...countBy(donors, (d) => d.bloodType)].map(([_id, n]) => ({ _id, n }));

  const stateNames = new Map(states.map((s) => [s.code, s.nameAr]));
  const typeMap = new Map(byType.map((t) => [t._id, t.n]));
  const maxState = Math.max(1, ...byState.map((s) => s.n));
  const maxType = Math.max(1, ...byType.map((t) => t.n));

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="إجمالي المتبرعين" value={total} />
        <Stat label="متاحون الآن" value={available} tone="ok" />
        <Stat label="في فترة راحة" value={resting} tone="wait" />
        <Stat label="جدد هذا الأسبوع" value={newThisWeek} />
        <Stat label="الحسابات" value={users} />
        <Stat label="مخفيون باختيارهم" value={hidden} />
        <Stat label="موقوفون" value={suspended} tone="danger" />
        <Link href="/admin/reports" className="block">
          <Stat label="بلاغات مفتوحة" value={openReportsCount} tone={openReportsCount ? 'danger' : undefined} />
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-[17px] font-bold">المتبرعون حسب الولاية</h2>
          {byState.length === 0 ? (
            <p className="mt-3 text-[14px] text-ink-soft">لا يوجد متبرعون مسجّلون بعد.</p>
          ) : (
            <ul className="mt-4 grid gap-2.5">
              {byState.map((s) => (
                <li key={s._id} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-[14px]">
                  <span className="truncate">{stateNames.get(s._id) ?? s._id}</span>
                  <span className="h-2.5 rounded-full bg-mist">
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${(s.n / maxState) * 100}%` }} />
                  </span>
                  <span className="text-end font-semibold">{s.n}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <h2 className="text-[17px] font-bold">المتبرعون حسب الفصيلة</h2>
          <ul className="mt-4 grid gap-2.5">
            {BLOOD_TYPES.map((t) => {
              const n = typeMap.get(t) ?? 0;
              return (
                <li key={t} className="grid grid-cols-[50px_1fr_40px] items-center gap-3 text-[14px]">
                  <span className="ltr font-bold text-brand-deep">{t}</span>
                  <span className="h-2.5 rounded-full bg-mist">
                    <span className="block h-full rounded-full bg-nile" style={{ width: `${(n / maxType) * 100}%` }} />
                  </span>
                  <span className="text-end font-semibold">{n}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="card p-5">
        <h2 className="text-[17px] font-bold">آخر الإجراءات الإدارية</h2>
        {audit.length === 0 ? (
          <p className="mt-3 text-[14px] text-ink-soft">لا توجد إجراءات بعد.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-[14px]">
            {audit.map((a) => (
              <li key={String(a._id)} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>{a.action} <span className="text-ink-soft">{a.target}</span></span>
                <span className="text-ink-soft"><span className="ltr">{a.adminEmail}</span> · {formatDate(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'ok' | 'wait' | 'danger' }) {
  const color = tone === 'ok' ? 'text-ok' : tone === 'wait' ? 'text-wait' : tone === 'danger' ? 'text-brand' : 'text-ink';
  return (
    <div className="card p-4">
      <p className="text-[13px] text-ink-soft">{label}</p>
      <p className={`mt-1 text-[28px] font-bold leading-none ${color}`}>{value.toLocaleString('ar-SD')}</p>
    </div>
  );
}
