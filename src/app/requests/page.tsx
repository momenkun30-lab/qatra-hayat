import type { Metadata } from 'next';
import Link from 'next/link';
import { HandHeart, ListChecks, Plus } from 'lucide-react';
import RequestCard from '@/components/requests/RequestCard';
import PushToggle from '@/components/requests/PushToggle';
import { currentUser } from '@/lib/auth';
import { getStates, stateName } from '@/lib/data';
import { db } from '@/lib/db';
import { BLOOD_TYPES } from '@/lib/constants';
import { C, fromSnap, list, type BloodRequestDoc, type DonorDoc } from '@/lib/models';
import { isOpen } from '@/lib/requests';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'طلبات الدم',
  description: 'طلبات دم مفتوحة راجعتها الإدارة، حسب الولاية وفصيلة الدم. استجب إن كنت تستطيع المساعدة.',
};

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ state?: string; type?: string }> }) {
  const sp = await searchParams;
  const [states, user] = await Promise.all([getStates(), currentUser().catch(() => null)]);
  const fs = await db();
  const donor = user ? fromSnap<DonorDoc>(await fs.collection(C.donors).doc(user._id).get()) : null;
  const state = states.some((s) => s.code === sp.state) ? sp.state! : '';
  const type = (BLOOD_TYPES as readonly string[]).includes(sp.type ?? '') ? sp.type! : '';

  const now = new Date();
  const open = (await list<BloodRequestDoc>(fs.collection(C.requests).where('status', '==', 'open')))
    .filter((r) => isOpen(r, now) && (!state || r.stateCode === state) && (!type || r.bloodType === type))
    .sort((a, b) => (a.urgency === b.urgency ? +new Date(b.createdAt) - +new Date(a.createdAt) : a.urgency === 'urgent' ? -1 : 1))
    .slice(0, 100);
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        <header>
          <h1 className="text-[32px] font-bold leading-tight">طلبات الدم</h1>
          <p className="mt-2 text-[17px] leading-8 text-ink-soft">
            طلبات مفتوحة راجعتها الإدارة. إن كانت فصيلتك مناسبة وتستطيع المساعدة، افتح الطلب واضغط «أستطيع المساعدة».
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/requests/new" className="btn-primary">
              <Plus size={18} aria-hidden />
              اطلب دماً
            </Link>
            {user && (
              <Link href="/requests/mine" className="btn-secondary">
                <ListChecks size={18} aria-hidden />
                طلباتي
              </Link>
            )}
          </div>
        </header>

        {donor && vapid && <PushToggle publicKey={vapid} />}

        <form method="get" className="card grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]" aria-label="تصفية الطلبات">
          <select name="state" defaultValue={state} className="field" aria-label="الولاية">
            <option value="">كل الولايات</option>
            {states.map((s) => (
              <option key={s.code} value={s.code}>{s.nameAr}</option>
            ))}
          </select>
          <select name="type" defaultValue={type} className="field ltr" aria-label="فصيلة الدم">
            <option value="">كل الفصائل</option>
            {BLOOD_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <button type="submit" className="btn-secondary">عرض</button>
        </form>

        {open.length === 0 ? (
          <div className="card p-8 text-center">
            <HandHeart size={34} className="mx-auto text-brand" aria-hidden />
            <p className="mt-3 text-[18px] font-bold">لا توجد طلبات مفتوحة {state || type ? 'بهذه التصفية' : 'الآن'}</p>
            <p className="mt-1 text-ink-soft">فعّل الإشعارات ليصلك أي طلب جديد لفصيلتك في ولايتك.</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {open.map((r) => (
              <RequestCard key={r._id} r={r} stateName={stateName(states, r.stateCode)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
