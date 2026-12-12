import { fail, guardUser, json, readJson } from '@/lib/api';
import { Donor } from '@/lib/models';
import { donationSchema } from '@/lib/validation';
import { computeUnavailableUntil, type Sex } from '@/lib/deferral';

/** تسجيل تبرع جديد: يحوّل الحالة فوراً إلى «غير متاح مؤقتاً» حتى نهاية فترة الراحة */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const parsed = donationSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('راجع بيانات التبرع');

  const donor = await Donor.findOne({ userId: g.user._id });
  if (!donor) return fail('لا يوجد ملف متبرع', 404);

  const result = computeUnavailableUntil({
    donatedAt: parsed.data.donatedAt,
    type: parsed.data.type,
    sex: donor.sex as Sex,
    customUntil: parsed.data.customUntil,
  });
  if (!result.ok) return fail(result.error, 422);

  donor.set({
    lastDonationAt: parsed.data.donatedAt,
    lastDonationType: parsed.data.type,
    unavailableUntil: result.until,
    awaitingConfirm: true,
    availableNotifiedAt: null,
  });
  await donor.save();
  return json({ ok: true, until: result.until.toISOString() });
}
