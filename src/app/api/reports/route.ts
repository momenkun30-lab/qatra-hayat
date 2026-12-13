import { clientIp, fail, hashIp, isSameOrigin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C } from '@/lib/models';
import { reportSchema } from '@/lib/validation';
import { REPORTS_TO_SUSPEND } from '@/lib/constants';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail('طلب غير مسموح', 403);
  const parsed = reportSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('اختر سبب البلاغ');

  const fs = await db();
  const donorRef = fs.collection(C.donors).doc(parsed.data.donorId);
  if (!(await donorRef.get()).exists) return fail('المتبرع غير موجود', 404);

  const reporterHash = hashIp(clientIp(req));
  // بلاغ واحد لكل جهاز على نفس المتبرع: المعرّف ثابت، و create يرفض التكرار
  try {
    await fs
      .collection(C.reports)
      .doc(`${parsed.data.donorId}_${reporterHash}`)
      .create({ ...parsed.data, reporterHash, status: 'open', createdAt: new Date() });
  } catch {
    return json({ ok: true, duplicate: true });
  }

  const open = await fs.collection(C.reports).where('donorId', '==', parsed.data.donorId).where('status', '==', 'open').count().get();
  if (open.data().count >= REPORTS_TO_SUSPEND) {
    await donorRef.update({ suspended: true, suspendedReason: 'reports', updatedAt: new Date() });
  }
  return json({ ok: true });
}
