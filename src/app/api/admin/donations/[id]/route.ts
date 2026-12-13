import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type DonationDoc, type DonorDoc } from '@/lib/models';
import { donationReviewSchema, objectId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/**
 * تأكيد أو رفض تبرع مسجّل — المؤكد فقط يدخل الإحصائيات ولوحة الأكثر تبرعاً.
 * يتم داخل معاملة: لا يمكن احتساب التبرع نفسه مرتين، وعدّاد المتبرع يُحدَّث مع الحالة معاً.
 */
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = donationReviewSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.donations).doc(id);
  const outcome = await fs.runTransaction(async (tx) => {
    const donation = fromSnap<DonationDoc>(await tx.get(ref));
    if (!donation) return 'missing' as const;
    if (donation.status !== 'pending') return 'reviewed' as const;
    const donorRef = fs.collection(C.donors).doc(donation.donorId);
    const donor = fromSnap<DonorDoc>(await tx.get(donorRef));
    const now = new Date();
    tx.update(ref, { status: parsed.data.status, reviewedAt: now, reviewedBy: g.user.email });
    if (parsed.data.status === 'confirmed' && donor) {
      const at = new Date(donation.donatedAt);
      const prev = donor.lastConfirmedDonationAt ? new Date(donor.lastConfirmedDonationAt) : null;
      tx.update(donorRef, {
        confirmedDonations: (donor.confirmedDonations ?? 0) + 1,
        lastConfirmedDonationAt: prev && prev > at ? prev : at,
      });
    }
    return 'ok' as const;
  });
  if (outcome === 'missing') return fail('غير موجود', 404);
  if (outcome === 'reviewed') return fail('تمت مراجعة هذا التبرع من قبل', 409);
  await audit(g.user, parsed.data.status === 'confirmed' ? 'تأكيد تبرع' : 'رفض تبرع', id);
  return json({ ok: true });
}
