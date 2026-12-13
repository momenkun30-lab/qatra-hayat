import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { Donation } from '@/lib/models';
import { donationReviewSchema, objectId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** تأكيد أو رفض تبرع مسجّل — المؤكد فقط يدخل الإحصائيات ولوحة الأكثر تبرعاً */
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = donationReviewSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const donation = await Donation.findByIdAndUpdate(
    id,
    { status: parsed.data.status, reviewedAt: new Date(), reviewedBy: g.user.email },
    { new: true },
  );
  if (!donation) return fail('غير موجود', 404);
  await audit(g.user, parsed.data.status === 'confirmed' ? 'تأكيد تبرع' : 'رفض تبرع', id);
  return json({ ok: true });
}
