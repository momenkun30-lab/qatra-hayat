import { clientIp, fail, hashIp, isSameOrigin, json, readJson, verifyTurnstile } from '@/lib/api';
import { db } from '@/lib/db';
import { Donor, RevealLog } from '@/lib/models';
import { revealSchema } from '@/lib/validation';
import { availabilityOf } from '@/lib/deferral';
import { formatPhone } from '@/lib/phone';
import { REVEAL_LIMIT_PER_HOUR } from '@/lib/constants';

/** كشف رقم متبرع واحد: يتحقق من الموافقة والتوفر وحد الطلبات والبوتات، ويسجّل العملية */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail('طلب غير مسموح', 403);
  const parsed = revealSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const ip = clientIp(req);
  const ipHash = hashIp(ip);
  await db();

  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await RevealLog.countDocuments({ ipHash, createdAt: { $gte: since } });
  if (recent >= REVEAL_LIMIT_PER_HOUR) {
    return fail('وصلت للحد المسموح من الأرقام خلال ساعة. إن كانت الحالة عاجلة فتواصل مع أقرب بنك دم.', 429);
  }

  if (!(await verifyTurnstile(parsed.data.token, ip))) return fail('تعذّر التحقق، حاول مرة أخرى', 403);

  const donor = await Donor.findById(parsed.data.donorId)
    .select('phone showPhone visible suspended unavailableUntil awaitingConfirm')
    .lean();
  if (!donor || !donor.visible || donor.suspended || !donor.showPhone) return fail('هذا المتبرع غير متاح حالياً', 404);
  if (availabilityOf({ unavailableUntil: donor.unavailableUntil, awaitingConfirm: donor.awaitingConfirm }) !== 'available') {
    return fail('هذا المتبرع في فترة راحة الآن', 409);
  }

  await RevealLog.create({ donorId: donor._id, ipHash });
  return json({ ok: true, phone: donor.phone, display: formatPhone(donor.phone) });
}
