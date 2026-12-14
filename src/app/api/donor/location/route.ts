import { fail, guardUser, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type DonorDoc } from '@/lib/models';
import { locationSchema } from '@/lib/validation';
import { roundGeo } from '@/lib/geo';

/**
 * تحديث موقع المتبرع تلقائياً (بموافقته فقط). يُخزَّن مقرّباً (~1 كم) ولا يُعرض لأحد؛
 * يُستخدم لترتيب المتبرعين الأقرب للمريض وإظهار المسافة التقريبية.
 */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const parsed = locationSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('موقع غير صالح');
  const fs = await db();
  const ref = fs.collection(C.donors).doc(g.user._id);
  const donor = fromSnap<DonorDoc>(await ref.get());
  if (!donor) return fail('لا يوجد ملف متبرع', 404);
  if (!donor.locationConsent) return fail('تحديث الموقع غير مفعّل', 403);
  await ref.update({ geo: roundGeo(parsed.data), geoAt: new Date() });
  return json({ ok: true });
}
