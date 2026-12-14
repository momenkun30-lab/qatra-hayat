import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Plus } from 'lucide-react';
import RequestCard from '@/components/requests/RequestCard';
import { currentUser } from '@/lib/auth';
import { getStates, stateName } from '@/lib/data';
import { db } from '@/lib/db';
import { C, list, type BloodRequestDoc } from '@/lib/models';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'طلباتي', robots: { index: false } };

export default async function MyRequestsPage() {
  const user = await currentUser();
  if (!user) redirect('/login?next=/requests/mine');
  const [states, rows] = await Promise.all([
    getStates(true),
    (async () => list<BloodRequestDoc>((await db()).collection(C.requests).where('requesterUid', '==', user._id)))(),
  ]);
  const now = Date.now();
  const mine = rows
    .map((r) => (r.status === 'open' && r.expiresAt && +new Date(r.expiresAt) <= now ? { ...r, status: 'expired' as const } : r))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));

  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[32px] font-bold leading-tight">طلباتي</h1>
          <Link href="/requests/new" className="btn-primary">
            <Plus size={18} aria-hidden />
            طلب جديد
          </Link>
        </header>
        {mine.length === 0 ? (
          <p className="card p-8 text-center text-ink-soft">لم تنشئ أي طلب بعد.</p>
        ) : (
          <div className="grid gap-3">
            {mine.map((r) => (
              <RequestCard key={r._id} r={r} stateName={stateName(states, r.stateCode)} showStatus />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
