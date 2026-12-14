import { clientIp, fail, hashIp, isSameOrigin, json, readJson, verifyTurnstile } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type DonorDoc } from '@/lib/models';
import { revealSchema } from '@/lib/validation';
import { availabilityOf } from '@/lib/deferral';
import { formatPhone } from '@/lib/phone';
import { REVEAL_LIMIT_PER_HOUR } from '@/lib/constants';

const HOUR = 60 * 60 * 1000;

/** كشف رقم متبرع واحد: يتحقق من الموافقة والتوفر وحد الطلبات والبوتات */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail('طلب غير مسموح', 403);
  const parsed = revealSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const ip = clientIp(req);
  const ipHash = hashIp(ip);
  const fs = await db();

  // حد الطلبات لكل جهاز في الساعة (عدّاد داخل معاملة)
  const rateRef = fs.collection(C.rate).doc(ipHash);
  const allowed = await fs.runTransaction(async (tx) => {
    const snap = await tx.get(rateRef);
    const now = Date.now();
    const start = snap.exists ? (snap.get('windowStart') as { toMillis: () => number }).toMillis() : 0;
    const count = snap.exists && now - start < HOUR ? (snap.get('count') as number) : 0;
    if (count >= REVEAL_LIMIT_PER_HOUR) return false;
    tx.set(rateRef, { windowStart: count === 0 ? new Date(now) : new Date(start), count: count + 1 });
    return true;
  });
  if (!allowed) {
    return fail('وصلت للحد المسموح من الأرقام خلال ساعة. إن كانت الحالة عاجلة فتواصل مع أقرب بنك دم.', 429);
  }

  if (!(await verifyTurnstile(parsed.data.token, ip))) return fail('تعذّر التحقق، حاول مرة أخرى', 403);

  const donor = fromSnap<DonorDoc>(await fs.collection(C.donors).doc(parsed.data.donorId).get());
  if (!donor || !donor.visible || donor.suspended || !donor.showPhone) return fail('هذا المتبرع غير متاح حالياً', 404);
  if (availabilityOf({ unavailableUntil: donor.unavailableUntil, awaitingConfirm: donor.awaitingConfirm }) !== 'available') {
    return fail('هذا المتبرع في فترة راحة الآن', 409);
  }
  return json({
    ok: true,
    phone: donor.phone,
    display: formatPhone(donor.phone),
    phone2: donor.phone2 ?? '',
    display2: donor.phone2 ? formatPhone(donor.phone2) : '',
    email: donor.email ?? '',
  });
}
