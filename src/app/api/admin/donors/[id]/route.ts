import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, list, type DonorDoc, type ReportDoc } from '@/lib/models';
import { objectId } from '@/lib/validation';
import { deleteDonorData } from '@/lib/donors';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({ suspended: z.boolean() });

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.donors).doc(id);
  const donor = fromSnap<DonorDoc>(await ref.get());
  if (!donor) return fail('غير موجود', 404);
  await ref.update({ suspended: parsed.data.suspended, suspendedReason: parsed.data.suspended ? 'admin' : '', updatedAt: new Date() });

  if (!parsed.data.suspended) {
    const open = await list<ReportDoc>(fs.collection(C.reports).where('donorId', '==', id).where('status', '==', 'open'));
    const batch = fs.batch();
    open.forEach((r) => batch.update(fs.collection(C.reports).doc(r._id), { status: 'dismissed' }));
    await batch.commit();
  }
  await audit(g.user, parsed.data.suspended ? 'إيقاف متبرع' : 'إعادة تفعيل متبرع', donor.fullName);
  return json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const donor = await deleteDonorData(id);
  if (!donor) return fail('غير موجود', 404);
  await audit(g.user, 'حذف متبرع', donor.fullName);
  return json({ ok: true });
}
