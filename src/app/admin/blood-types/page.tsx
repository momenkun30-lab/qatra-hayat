import AdminButton from '@/components/admin/AdminButton';
import { db } from '@/lib/db';
import { BloodTypeModel, Donor } from '@/lib/models';

export default async function AdminBloodTypes() {
  await db();
  const now = new Date();
  const [types, totals, available] = await Promise.all([
    BloodTypeModel.find().sort({ order: 1 }).lean(),
    Donor.aggregate<{ _id: string; n: number }>([{ $group: { _id: '$bloodType', n: { $sum: 1 } } }]),
    Donor.aggregate<{ _id: string; n: number }>([
      {
        $match: {
          visible: true,
          suspended: false,
          awaitingConfirm: { $ne: true },
          $or: [{ unavailableUntil: null }, { unavailableUntil: { $lte: now } }],
        },
      },
      { $group: { _id: '$bloodType', n: { $sum: 1 } } },
    ]),
  ]);
  const t = new Map(totals.map((x) => [x._id, x.n]));
  const a = new Map(available.map((x) => [x._id, x.n]));

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {types.map((b) => (
        <article key={b.code} className="card flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="type-chip">{b.code}</span>
            <div className="text-[14px]">
              <p className="font-semibold">{t.get(b.code) ?? 0} متبرع</p>
              <p className="text-ok">{a.get(b.code) ?? 0} متاح الآن</p>
            </div>
          </div>
          {b.active ? (
            <AdminButton url={`/api/admin/blood-types/${encodeURIComponent(b.code)}`} body={{ active: false }} label="إخفاء من الاختيارات" confirm="إخفاء هذه الفصيلة من البحث والتسجيل؟" />
          ) : (
            <AdminButton url={`/api/admin/blood-types/${encodeURIComponent(b.code)}`} body={{ active: true }} label="تفعيل" tone="ok" />
          )}
        </article>
      ))}
    </div>
  );
}
