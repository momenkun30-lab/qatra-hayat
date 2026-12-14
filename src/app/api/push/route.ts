import { fail, guardUser, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type PushSubDoc } from '@/lib/models';
import { pushSubSchema } from '@/lib/validation';
import { subId } from '@/lib/requests';

/** تفعيل إشعارات الهاتف لهذا الجهاز (لحساب المستخدم الحالي) */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const parsed = pushSubSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('اشتراك غير صالح');
  const fs = await db();
  await fs.collection(C.pushSubs).doc(subId(parsed.data.endpoint)).set({
    uid: g.user._id,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
    createdAt: new Date(),
  });
  return json({ ok: true });
}

/** إيقاف الإشعارات لهذا الجهاز */
export async function DELETE(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const body = (await readJson<{ endpoint?: string }>(req)) ?? {};
  if (typeof body.endpoint !== 'string' || body.endpoint.length > 1000) return fail('طلب غير صالح');
  const fs = await db();
  const ref = fs.collection(C.pushSubs).doc(subId(body.endpoint));
  const sub = fromSnap<PushSubDoc>(await ref.get());
  if (sub && sub.uid === g.user._id) await ref.delete();
  return json({ ok: true });
}
