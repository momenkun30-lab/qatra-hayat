import { timingSafeEqual } from 'node:crypto';
import { json } from '@/lib/api';
import { SITE_URL } from '@/lib/site';
import { db } from '@/lib/db';
import { C, fromSnap, list, type BloodRequestDoc, type DonorDoc, type UserDoc } from '@/lib/models';

export const dynamic = 'force-dynamic';

/**
 * يعمل يومياً عبر Vercel Cron: يجد المتبرعين الذين انتهت فترة راحتهم،
 * ويرسل لهم تذكيراً بالبريد (إن كان Resend مفعّلاً) ليؤكدوا جاهزيتهم،
 * ويغلق طلبات الدم التي انتهت مدتها.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !sameSecret(req.headers.get('authorization') ?? '', `Bearer ${secret}`)) {
    return json({ ok: false }, 401);
  }
  const fs = await db();
  const now = Date.now();
  const due = (await list<DonorDoc>(fs.collection(C.donors).where('awaitingConfirm', '==', true)))
    .filter((d) => !d.availableNotifiedAt && d.unavailableUntil && new Date(d.unavailableUntil).getTime() <= now)
    .slice(0, 500);

  let emailed = 0;
  for (const d of due) {
    const user = fromSnap<UserDoc>(await fs.collection(C.users).doc(d.userId).get());
    if (user?.email && (await sendAvailableEmail(user.email, d.fullName.split(' ')[0]))) emailed++;
    await fs.collection(C.donors).doc(d._id).update({ availableNotifiedAt: new Date() });
  }
  // طلبات الدم التي انتهت مدتها تُغلق تلقائياً
  const expired = (await list<BloodRequestDoc>(fs.collection(C.requests).where('status', '==', 'open'))).filter(
    (r) => r.expiresAt && new Date(r.expiresAt).getTime() <= now,
  );
  for (const r of expired) await fs.collection(C.requests).doc(r._id).update({ status: 'expired', closedAt: new Date() });

  return json({ ok: true, due: due.length, emailed, expiredRequests: expired.length });
}

async function sendAvailableEmail(to: string, firstName: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return false;
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.8;color:#1D1B1C">
    <p>أهلاً ${escapeHtml(firstName)}،</p>
    <p>انتهت فترة الراحة بعد تبرعك الأخير. شكراً لأنك كنت سبباً في حياة إنسان.</p>
    <p>إن كنت بصحة جيدة ومستعداً للتبرع مجدداً، أكّد جاهزيتك لتظهر للباحثين:</p>
    <p><a href="${SITE_URL}/profile" style="background:#C81E3A;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;display:inline-block">أنا مستعد</a></p>
    <p style="color:#6B6466;font-size:14px">قطرة حياة — لا تظهر في البحث إلا بعد تأكيدك.</p></div>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject: 'عدت متاحاً للتبرع — قطرة حياة', html }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/** مقارنة ثابتة الزمن حتى لا يُستنتج السر من زمن الاستجابة */
function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
