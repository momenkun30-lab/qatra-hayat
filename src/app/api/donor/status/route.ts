import { fail, guardUser, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type DonorDoc } from '@/lib/models';
import { statusSchema } from '@/lib/validation';

/**
 * confirm: يؤكد المتبرع جاهزيته بعد انتهاء فترة الراحة (لا يُقبل قبلها)
 * show / hide: إظهار أو إخفاء المتبرع من نتائج البحث
 */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const parsed = statusSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.donors).doc(g.user._id);
  const donor = fromSnap<DonorDoc>(await ref.get());
  if (!donor) return fail('لا يوجد ملف متبرع', 404);

  const now = new Date();
  switch (parsed.data.action) {
    case 'confirm':
      if (donor.unavailableUntil && new Date(donor.unavailableUntil).getTime() > now.getTime()) {
        return fail('فترة الراحة لم تنتهِ بعد. سلامتك أولاً.', 409);
      }
      await ref.update({ awaitingConfirm: false, lastConfirmedAt: now, updatedAt: now });
      break;
    case 'show':
      await ref.update({ visible: true, lastConfirmedAt: now, updatedAt: now });
      break;
    case 'hide':
      await ref.update({ visible: false, updatedAt: now });
      break;
  }
  return json({ ok: true });
}
