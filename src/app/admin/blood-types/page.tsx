import AdminButton from '@/components/admin/AdminButton';
import { db } from '@/lib/db';
import { C, list, type BloodTypeDoc } from '@/lib/models';
import { allDonors, countBy, isAvailableNow } from '@/lib/admin-data';

export default async function AdminBloodTypes() {
  const fs = await db();
  const now = new Date();
  const [types, donors] = await Promise.all([
    list<BloodTypeDoc>(fs.collection(C.bloodTypes)).then((r) => r.sort((a, b) => a.order - b.order)),
    allDonors(),
  ]);
  const t = countBy(donors, (d) => d.bloodType);
  const a = countBy(donors.filter((d) => isAvailableNow(d, now)), (d) => d.bloodType);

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
