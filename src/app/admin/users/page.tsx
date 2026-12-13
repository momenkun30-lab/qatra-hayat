import { Ban, RotateCcw, ShieldCheck, ShieldOff } from 'lucide-react';
import AdminButton from '@/components/admin/AdminButton';
import { currentAdmin } from '@/lib/auth';
import { allDonors, allUsers, time } from '@/lib/admin-data';
import { formatDate } from '@/lib/format';

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const me = await currentAdmin();
  const q = (sp.q ?? '').trim().slice(0, 80);
  const needle = q.toLowerCase();
  const users = (await allUsers())
    .filter((u) => !needle || u.email.toLowerCase().includes(needle) || (u.name ?? '').toLowerCase().includes(needle))
    .sort((a, b) => time(b.createdAt) - time(a.createdAt))
    .slice(0, 100);
  const donorIds = new Set((await allDonors()).map((d) => d.userId));

  return (
    <div className="grid gap-5">
      <form className="card flex gap-3 p-4" method="get">
        <input name="q" defaultValue={sp.q} placeholder="بحث بالبريد أو الاسم" className="field min-h-[44px]" />
        <button className="btn-primary min-h-[44px]">بحث</button>
      </form>
      <div className="grid gap-3">
        {users.map((u) => {
          const id = String(u._id);
          const self = me && String(me._id) === id;
          return (
            <article key={id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="flex flex-wrap items-center gap-2 font-bold">
                  {u.name || '—'}
                  {u.role === 'admin' && <span className="badge bg-nile-soft text-nile">مدير</span>}
                  {u.banned && <span className="badge bg-brand-blush text-brand-deep">محظور</span>}
                  {donorIds.has(id) && <span className="badge bg-ok-soft text-ok">متبرع</span>}
                </p>
                <p className="ltr text-start text-[14px] text-ink-soft">{u.email}</p>
                <p className="text-[13px] text-ink-soft">انضم {formatDate(u.createdAt)} · آخر دخول {formatDate(u.lastLoginAt)}</p>
              </div>
              {!self && (
                <div className="flex flex-wrap gap-2">
                  {u.role === 'admin' ? (
                    <AdminButton url={`/api/admin/users/${id}`} body={{ role: 'user' }} label="إزالة صلاحية المدير" icon={<ShieldOff size={14} aria-hidden />} confirm="إزالة صلاحيات الإدارة؟" />
                  ) : (
                    <AdminButton url={`/api/admin/users/${id}`} body={{ role: 'admin' }} label="ترقية لمدير" icon={<ShieldCheck size={14} aria-hidden />} confirm="منح هذا الحساب كل صلاحيات الإدارة؟" />
                  )}
                  {u.banned ? (
                    <AdminButton url={`/api/admin/users/${id}`} body={{ banned: false }} label="رفع الحظر" tone="ok" icon={<RotateCcw size={14} aria-hidden />} />
                  ) : (
                    <AdminButton url={`/api/admin/users/${id}`} body={{ banned: true }} label="حظر" tone="danger" confirm="حظر الحساب وإيقاف ملف المتبرع؟" icon={<Ban size={14} aria-hidden />} />
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
