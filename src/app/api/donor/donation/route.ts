import { fail, guardUser, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, list, type DonationDoc, type DonorDoc } from '@/lib/models';
import { donationSchema } from '@/lib/validation';
import { computeUnavailableUntil, type Sex } from '@/lib/deferral';

/** تسجيل تبرع جديد: يحوّل الحالة فوراً إلى «غير متاح مؤقتاً» حتى نهاية فترة الراحة */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const parsed = donationSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('راجع بيانات التبرع');

  const fs = await db();
  const donorRef = fs.collection(C.donors).doc(g.user._id);
  const donor = fromSnap<DonorDoc>(await donorRef.get());
  if (!donor) return fail('لا يوجد ملف متبرع', 404);

  const result = computeUnavailableUntil({
    donatedAt: parsed.data.donatedAt,
    type: parsed.data.type,
    sex: donor.sex as Sex,
    customUntil: parsed.data.customUntil,
  });
  if (!result.ok) return fail(result.error, 422);

  await donorRef.update({
    lastDonationAt: parsed.data.donatedAt,
    lastDonationType: parsed.data.type,
    unavailableUntil: result.until,
    awaitingConfirm: true,
    availableNotifiedAt: null,
    updatedAt: new Date(),
  });

  // سجل التبرع للإحصائيات: بانتظار تأكيد الإدارة، ولا نكرر تبرعاً بنفس اليوم
  const day = new Date(parsed.data.donatedAt);
  day.setUTCHours(0, 0, 0, 0);
  const next = day.getTime() + 24 * 60 * 60 * 1000;
  const mine = await list<DonationDoc>(fs.collection(C.donations).where('donorId', '==', donor._id));
  const sameDay = mine.some((d) => d.status !== 'rejected' && +new Date(d.donatedAt) >= day.getTime() && +new Date(d.donatedAt) < next);
  if (!sameDay) {
    await fs.collection(C.donations).add({
      donorId: donor._id,
      type: parsed.data.type,
      donatedAt: parsed.data.donatedAt,
      status: 'pending',
      reviewedAt: null,
      reviewedBy: '',
      createdAt: new Date(),
    });
  }
  return json({ ok: true, until: result.until.toISOString() });
}
