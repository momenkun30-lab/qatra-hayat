import { fail, guardUser, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type BloodRequestDoc } from '@/lib/models';
import { objectId, requestOwnerSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

/** صاحب الطلب يغلقه: «تم توفير الدم» أو «إلغاء» */
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = requestOwnerSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.requests).doc(id);
  const r = fromSnap<BloodRequestDoc>(await ref.get());
  if (!r || r.requesterUid !== g.user._id) return fail('الطلب غير موجود', 404);
  if (r.status !== 'pending' && r.status !== 'open') return fail('هذا الطلب مغلق بالفعل', 409);
  await ref.update({ status: parsed.data.action === 'fulfilled' ? 'fulfilled' : 'cancelled', closedAt: new Date() });
  return json({ ok: true });
}
