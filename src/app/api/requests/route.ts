import { fail, guardUser, json, readJson, zodFields } from '@/lib/api';
import { db } from '@/lib/db';
import { getStates } from '@/lib/data';
import { C, list, type BloodRequestDoc } from '@/lib/models';
import { requestSchema } from '@/lib/validation';
import { MAX_ACTIVE_PER_USER, MAX_PER_DAY } from '@/lib/requests';

/** إنشاء طلب دم: يبدأ «بانتظار مراجعة الإدارة»، ولا تُرسل الإشعارات إلا بعد الموافقة */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const parsed = requestSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('راجع بيانات الطلب', 400, zodFields(parsed.error));

  const states = await getStates();
  if (!states.some((s) => s.code === parsed.data.stateCode)) return fail('اختر الولاية', 400, { stateCode: 'اختر الولاية' });

  const fs = await db();
  const mine = await list<BloodRequestDoc>(fs.collection(C.requests).where('requesterUid', '==', g.user._id));
  const now = Date.now();
  const active = mine.filter((r) => r.status === 'pending' || (r.status === 'open' && (!r.expiresAt || +new Date(r.expiresAt) > now)));
  if (active.length >= MAX_ACTIVE_PER_USER) return fail(`لديك ${active.length} طلبات نشطة. أغلق طلباً قبل إنشاء طلب جديد.`, 429);
  if (mine.filter((r) => now - +new Date(r.createdAt) < 24 * 60 * 60 * 1000).length >= MAX_PER_DAY) {
    return fail('وصلت إلى الحد اليومي للطلبات. حاول غداً أو تواصل معنا.', 429);
  }

  const ref = await fs.collection(C.requests).add({
    ...parsed.data,
    requesterUid: g.user._id,
    requesterName: g.user.name || '',
    status: 'pending',
    reviewNote: '',
    reviewedBy: '',
    reviewedAt: null,
    expiresAt: null,
    closedAt: null,
    notified: 0,
    responders: 0,
    createdAt: new Date(),
  });
  return json({ ok: true, id: ref.id }, 201);
}
