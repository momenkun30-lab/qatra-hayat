import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { EyeOff, Pencil, ShieldCheck, Users } from 'lucide-react';
import DonorForm from '@/components/DonorForm';
import QuoteCard from '@/components/QuoteCard';
import { currentUser } from '@/lib/auth';
import { getActiveBloodTypes, getStates, pickQuote } from '@/lib/data';
import { db } from '@/lib/db';
import { C } from '@/lib/models';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'استمارة المتبرع', robots: { index: false } };

export default async function RegisterPage() {
  const user = await currentUser();
  if (!user) redirect('/login?next=/register');
  if ((await (await db()).collection(C.donors).doc(user._id).get()).exists) redirect('/profile');

  const [states, bloodTypes, quote] = await Promise.all([getStates(), getActiveBloodTypes(), pickQuote('register')]);

  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <h1 className="text-[28px] font-bold leading-tight">أهلاً {user.name?.split(' ')[0] ?? ''}، خطوتان وتصبح متبرعاً</h1>
          <p className="mt-2 text-[16px] text-ink-soft">بياناتك تحت سيطرتك، ويمكنك تعديلها في أي وقت.</p>
          <div className="card mt-8 p-5 sm:p-7">
            <DonorForm
              mode="create"
              states={states}
              bloodTypes={bloodTypes}
              initial={{ fullName: user.name ?? '', bloodType: '', phone: '', phone2: '', email: user.email ?? '', stateCode: '', city: '', sex: '', age: '', hasChronicDisease: null, showPhone: false, showOnLeaderboard: false, locationConsent: false }}
            />
          </div>
        </div>

        <aside className="grid content-start gap-4">
          <QuoteCard quote={quote} />
          <div className="card grid gap-4 p-5 text-[15px] leading-7">
            <Fact icon={<Users size={18} aria-hidden />} title="من يرى بياناتي؟">
              الباحثون يرون اسمك الأول وفصيلتك وولايتك ومدينتك. الرقم يظهر فقط عند الضغط على «إظهار الرقم»، وبحد محدود لكل جهاز.
            </Fact>
            <Fact icon={<ShieldCheck size={18} aria-hidden />} title="كيف نحمي صحتك؟">
              عندما تسجّل تبرعاً نخفيك تلقائياً حتى تنتهي فترة الراحة الطبية، ثم نذكّرك.
            </Fact>
            <Fact icon={<Pencil size={18} aria-hidden />} title="هل أستطيع التعديل؟">
              نعم، من ملفك الشخصي في أي وقت: الرقم والولاية والحالة.
            </Fact>
            <Fact icon={<EyeOff size={18} aria-hidden />} title="وإن أردت التوقف؟">
              ضغطة واحدة تخفيك من البحث، وضغطة أخرى تحذف حسابك نهائياً.
            </Fact>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Fact({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-2 font-bold">
        <span className="text-nile">{icon}</span>
        {title}
      </p>
      <p className="mt-1 text-ink-soft">{children}</p>
    </div>
  );
}
