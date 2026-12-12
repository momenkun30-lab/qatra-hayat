import { fail, guardUser, json, readJson } from '@/lib/api';
import { Donor } from '@/lib/models';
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

  const donor = await Donor.findOne({ userId: g.user._id });
  if (!donor) return fail('لا يوجد ملف متبرع', 404);

  const now = new Date();
  switch (parsed.data.action) {
    case 'confirm':
      if (donor.unavailableUntil && donor.unavailableUntil.getTime() > now.getTime()) {
        return fail('فترة الراحة لم تنتهِ بعد. سلامتك أولاً.', 409);
      }
      donor.set({ awaitingConfirm: false, lastConfirmedAt: now });
      break;
    case 'show':
      donor.set({ visible: true, lastConfirmedAt: now });
      break;
    case 'hide':
      donor.set({ visible: false });
      break;
  }
  await donor.save();
  return json({ ok: true });
}
