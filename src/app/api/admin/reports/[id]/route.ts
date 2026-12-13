import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, list, type ReportDoc } from '@/lib/models';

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
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(id)) return fail('معرّف غير صالح');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.reports).doc(id);
  const report = fromSnap<ReportDoc>(await ref.get());
  if (!report) return fail('غير موجود', 404);
  await ref.update({ status: parsed.data.status });

  const donorRef = fs.collection(C.donors).doc(report.donorId);
  const donorSnap = await donorRef.get();
  if (parsed.data.suspendDonor && donorSnap.exists) {
    await donorRef.update({ suspended: true, suspendedReason: 'admin' });
  }
  if (parsed.data.reinstate) {
    const open = await list<ReportDoc>(fs.collection(C.reports).where('donorId', '==', report.donorId).where('status', '==', 'open'));
    const batch = fs.batch();
    open.forEach((r) => batch.update(fs.collection(C.reports).doc(r._id), { status: 'dismissed' }));
    // نعيد تفعيل من أُوقف تلقائياً بسبب البلاغات فقط (لا من أوقفه مدير يدوياً)
    if (donorSnap.exists && donorSnap.get('suspendedReason') === 'reports') {
      batch.update(donorRef, { suspended: false, suspendedReason: '' });
    }
    await batch.commit();
  }
  await audit(g.user, parsed.data.suspendDonor ? 'قبول بلاغ وإيقاف متبرع' : parsed.data.status === 'dismissed' ? 'رفض بلاغ' : 'معالجة بلاغ', id);
  return json({ ok: true });
}
