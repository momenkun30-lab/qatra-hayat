import { clientIp, fail, hashIp, isSameOrigin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { Donor, Report } from '@/lib/models';
import { reportSchema } from '@/lib/validation';
import { REPORTS_TO_SUSPEND } from '@/lib/constants';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail('طلب غير مسموح', 403);
  const parsed = reportSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('اختر سبب البلاغ');

  await db();
  const donor = await Donor.findById(parsed.data.donorId).select('_id').lean();
  if (!donor) return fail('المتبرع غير موجود', 404);

  const reporterHash = hashIp(clientIp(req));
  try {
    await Report.create({ ...parsed.data, reporterHash });
  } catch {
    // بلاغ واحد لكل جهاز على نفس المتبرع
    return json({ ok: true, duplicate: true });
  }

  const open = await Report.countDocuments({ donorId: donor._id, status: 'open' });
  if (open >= REPORTS_TO_SUSPEND) {
    await Donor.updateOne({ _id: donor._id }, { suspended: true, suspendedReason: 'reports' });
  }
  return json({ ok: true });
}
