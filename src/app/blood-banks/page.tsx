import type { Metadata } from 'next';
import BloodBanksExplorer from '@/components/banks/BloodBanksExplorer';
import { getStates } from '@/lib/data';
import { orderStates } from '@/lib/localities';

export const metadata: Metadata = {
  title: 'بنوك الدم في السودان',
  description: 'خريطة تفاعلية لمواقع بنوك الدم في ولايات السودان الثماني عشرة، مع وصف الموقع والاتجاهات.',
};

export default async function BloodBanksPage() {
  const states = orderStates(await getStates()).map((s) => ({ code: s.code, nameAr: s.nameAr }));
  return (
    <div className="container-qh py-10 sm:py-14">
      <div className="mx-auto grid max-w-6xl gap-6">
        <header>
          <h1 className="text-[32px] font-bold leading-tight">بنوك الدم</h1>
          <p className="mt-2 max-w-2xl text-[17px] leading-8 text-ink-soft">
            ابحث عن أقرب بنك دم بالمنطقة أو المدينة أو الولاية أو اسم المستشفى، وستتحرك الخريطة إليه مباشرة مع وصف موقعه وزر الاتجاهات.
          </p>
        </header>
        <BloodBanksExplorer states={states} />
      </div>
    </div>
  );
}
