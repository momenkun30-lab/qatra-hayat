import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import DonorForm from '@/components/DonorForm';
import { currentUser } from '@/lib/auth';
import { getActiveBloodTypes, getStates } from '@/lib/data';
import { db } from '@/lib/db';
import { C, fromSnap, type DonorDoc } from '@/lib/models';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'تعديل بياناتي', robots: { index: false } };

export default async function EditProfilePage() {
  const user = await currentUser();
  if (!user) redirect('/login?next=/profile/edit');
  const donor = fromSnap<DonorDoc>(await (await db()).collection(C.donors).doc(user._id).get());
  if (!donor) redirect('/register');
  const [states, bloodTypes] = await Promise.all([getStates(), getActiveBloodTypes()]);

  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto max-w-xl">
        <Link href="/profile" className="inline-flex items-center gap-1.5 text-[15px] text-ink-soft hover:text-ink">
          <ArrowRight size={16} aria-hidden />
          ملفي
        </Link>
        <h1 className="mt-4 text-[28px] font-bold">تعديل بياناتي</h1>
        <p className="mt-1 text-ink-soft">أي تعديل يظهر للباحثين فوراً.</p>
        <div className="card mt-8 p-5 sm:p-7">
          <DonorForm
            mode="edit"
            states={states}
            bloodTypes={bloodTypes}
            initial={{
              fullName: donor.fullName,
              bloodType: donor.bloodType,
              phone: donor.phone.replace('+249', '0'),
              phone2: donor.phone2 ? donor.phone2.replace('+249', '0') : '',
              email: donor.email ?? user.email ?? '',
              stateCode: donor.stateCode,
              city: donor.city,
              sex: donor.sex as 'male' | 'female',
              showPhone: true,
              showOnLeaderboard: Boolean(donor.showOnLeaderboard),
              // العمر بعد مرور السنوات منذ آخر حفظ
              age: donor.age ? String(donor.age + Math.max(0, Math.floor((Date.now() - +new Date(donor.ageAt ?? Date.now())) / (365.25 * 864e5)))) : '',
              hasChronicDisease: donor.hasChronicDisease === false ? false : null,
              locationConsent: Boolean(donor.locationConsent),
            }}
          />
        </div>
      </div>
    </div>
  );
}
