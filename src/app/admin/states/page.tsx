import StateEditor from '@/components/admin/StateEditor';
import { getStates } from '@/lib/data';
import { Donor } from '@/lib/models';

export default async function AdminStates() {
  const states = await getStates(true);
  const counts = new Map(
    (await Donor.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$stateCode', n: { $sum: 1 } } }])).map((c) => [c._id, c.n]),
  );
  return (
    <div className="grid gap-4">
      <p className="rounded-card bg-nile-soft p-4 text-[15px] leading-7">
        خريطة التجاور تحدد حلقات البحث: الحلقة 2 هي الولايات المجاورة، والحلقة 3 جيرانها. عدّل التجاور هنا وسيتغير البحث فوراً.
      </p>
      <div className="grid gap-3">
        {states.map((s) => (
          <div key={s.code}>
            <StateEditor state={s} all={states} />
            <p className="mt-1 px-2 text-[12px] text-ink-soft">{counts.get(s.code) ?? 0} متبرع مسجّل</p>
          </div>
        ))}
      </div>
    </div>
  );
}
