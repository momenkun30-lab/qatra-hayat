import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import RequestForm from '@/components/requests/RequestForm';
import { currentUser } from '@/lib/auth';
import { getStates } from '@/lib/data';
import { BLOOD_TYPES } from '@/lib/constants';
import { REQUEST_TTL_HOURS } from '@/lib/requests';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'طلب دم جديد', robots: { index: false } };

export default async function NewRequestPage() {
  const user = await currentUser();
  if (!user) redirect('/login?next=/requests/new');
  const states = await getStates();
  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto grid max-w-2xl gap-6">
        <header>
          <h1 className="text-[32px] font-bold leading-tight">طلب دم جديد</h1>
          <p className="mt-2 text-[17px] leading-8 text-ink-soft">
            تراجع الإدارة الطلب أولاً، ثم يُنشر لمدة {REQUEST_TTL_HOURS} ساعة ويصل إشعار للمتبرعين المتاحين بنفس الفصيلة في الولاية.
          </p>
        </header>
        <p className="flex gap-2 rounded-card border border-nile/20 bg-nile-soft p-4 text-[15px] leading-7">
          <ShieldCheck size={20} className="mt-1 shrink-0 text-nile" aria-hidden />
          المتبرع الذي يستجيب يظهر لك اسمه ورقمه في صفحة الطلب. التبرع يتم داخل المستشفى أو بنك الدم فقط، ولا بيع ولا شراء للدم.
        </p>
        <RequestForm states={states.map((s) => ({ code: s.code, nameAr: s.nameAr }))} bloodTypes={BLOOD_TYPES} />
      </div>
    </div>
  );
}
