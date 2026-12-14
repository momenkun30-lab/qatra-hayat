import { FieldValue } from 'firebase-admin/firestore';
import { fail, guardUser, json } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type BloodRequestDoc, type DonorDoc } from '@/lib/models';
import { objectId } from '@/lib/validation';
import { canDonateTo, isOpen } from '@/lib/requests';

type Ctx = { params: Promise<{ id: string }> };

/**
 * «أستطيع المساعدة»: يسجّل استجابة المتبرع، ويظهر رقمه لصاحب الطلب وحده (بموافقته بهذا الضغط).
 * داخل معاملة: لا تتكرر الاستجابة، والعدّاد يبقى صحيحاً.
 */
export async function POST(req: Request, { params }: Ctx) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');

  const fs = await db();
  const donor = fromSnap<DonorDoc>(await fs.collection(C.donors).doc(g.user._id).get());
  if (!donor) return fail('سجّل كمتبرع أولاً لتستطيع الاستجابة', 403);
  if (donor.suspended) return fail('بطاقتك موقوفة مؤقتاً للمراجعة', 403);

  const reqRef = fs.collection(C.requests).doc(id);
  const resRef = fs.collection(C.responses).doc(`${id}__${donor._id}`);
  const outcome = await fs.runTransaction(async (tx) => {
    const r = fromSnap<BloodRequestDoc>(await tx.get(reqRef));
    const existing = await tx.get(resRef);
    if (!r) return 'missing' as const;
    if (r.requesterUid === donor._id) return 'own' as const;
    if (!isOpen(r)) return 'closed' as const;
    if (!canDonateTo(donor.bloodType, r.bloodType)) return 'incompatible' as const;
    if (existing.exists) return 'done' as const;
    tx.set(resRef, {
      requestId: id,
      donorUid: donor._id,
      donorName: donor.fullName,
      bloodType: donor.bloodType,
      phone: donor.phone,
      phone2: donor.phone2 ?? '',
      createdAt: new Date(),
    });
    tx.update(reqRef, { responders: FieldValue.increment(1) });
    return 'ok' as const;
  });

  const errors = {
    missing: ['الطلب غير موجود', 404],
    own: ['هذا طلبك أنت', 409],
    closed: ['هذا الطلب لم يعد مفتوحاً', 409],
    incompatible: ['فصيلة دمك لا تناسب هذا الطلب', 409],
  } as const;
  if (outcome in errors) {
    const [msg, code] = errors[outcome as keyof typeof errors];
    return fail(msg, code);
  }
  return json({ ok: true, already: outcome === 'done' });
}

/** التراجع عن الاستجابة: يُحذف الرقم من قائمة صاحب الطلب */
export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const fs = await db();
  const reqRef = fs.collection(C.requests).doc(id);
  const resRef = fs.collection(C.responses).doc(`${id}__${g.user._id}`);
  await fs.runTransaction(async (tx) => {
    const existing = await tx.get(resRef);
    const r = await tx.get(reqRef);
    if (!existing.exists) return;
    tx.delete(resRef);
    if (r.exists) tx.update(reqRef, { responders: FieldValue.increment(-1) });
  });
  return json({ ok: true });
}
