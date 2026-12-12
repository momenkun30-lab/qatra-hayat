import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { Donor, Report } from '@/lib/models';
import { objectId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({
  status: z.enum(['resolved', 'dismissed']),
  suspendDonor: z.boolean().optional(),
  reinstate: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const report = await Report.findByIdAndUpdate(id, { status: parsed.data.status }, { new: true });
  if (!report) return fail('غير موجود', 404);

  if (parsed.data.suspendDonor) {
    await Donor.updateOne({ _id: report.donorId }, { suspended: true, suspendedReason: 'admin' });
  }
  if (parsed.data.reinstate) {
    await Report.updateMany({ donorId: report.donorId, status: 'open' }, { status: 'dismissed' });
    await Donor.updateOne({ _id: report.donorId, suspendedReason: 'reports' }, { suspended: false, suspendedReason: '' });
  }
  await audit(g.user, parsed.data.suspendDonor ? 'قبول بلاغ وإيقاف متبرع' : parsed.data.status === 'dismissed' ? 'رفض بلاغ' : 'معالجة بلاغ', id);
  return json({ ok: true });
}
