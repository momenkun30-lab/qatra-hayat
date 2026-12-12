import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { Donor, Report, RevealLog } from '@/lib/models';
import { objectId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({ suspended: z.boolean() });

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const donor = await Donor.findByIdAndUpdate(
    id,
    { suspended: parsed.data.suspended, suspendedReason: parsed.data.suspended ? 'admin' : '' },
    { new: true },
  ).select('fullName');
  if (!donor) return fail('غير موجود', 404);
  if (!parsed.data.suspended) await Report.updateMany({ donorId: id, status: 'open' }, { status: 'dismissed' });
  await audit(g.user, parsed.data.suspended ? 'إيقاف متبرع' : 'إعادة تفعيل متبرع', donor.fullName);
  return json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const donor = await Donor.findByIdAndDelete(id).select('fullName');
  if (!donor) return fail('غير موجود', 404);
  await Promise.all([Report.deleteMany({ donorId: id }), RevealLog.deleteMany({ donorId: id })]);
  await audit(g.user, 'حذف متبرع', donor.fullName);
  return json({ ok: true });
}
