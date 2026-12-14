import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { getStates, stateName } from '@/lib/data';
import { C, fromSnap, type BloodRequestDoc } from '@/lib/models';
import { objectId, requestReviewSchema } from '@/lib/validation';
import { notifyMatches, REQUEST_TTL_HOURS } from '@/lib/requests';

type Ctx = { params: Promise<{ id: string }> };

/** مراجعة طلب الدم: الموافقة تنشره لمدة 72 ساعة وترسل إشعارات الهاتف للمتبرعين المطابقين */
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = requestReviewSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.requests).doc(id);
  const now = new Date();
  const approve = parsed.data.action === 'approve';
  const r = await fs.runTransaction(async (tx) => {
    const cur = fromSnap<BloodRequestDoc>(await tx.get(ref));
    if (!cur || cur.status !== 'pending') return cur ? ('reviewed' as const) : null;
    const patch = approve
      ? { status: 'open' as const, reviewedAt: now, reviewedBy: g.user.email, reviewNote: parsed.data.note, expiresAt: new Date(now.getTime() + REQUEST_TTL_HOURS * 3600 * 1000) }
      : { status: 'rejected' as const, reviewedAt: now, reviewedBy: g.user.email, reviewNote: parsed.data.note, closedAt: now };
    tx.update(ref, patch);
    return { ...cur, ...patch } as BloodRequestDoc;
  });
  if (r === null) return fail('الطلب غير موجود', 404);
  if (r === 'reviewed') return fail('تمت مراجعة هذا الطلب من قبل', 409);

  await audit(g.user, approve ? 'request.approve' : 'request.reject', id);
  let notified = 0;
  if (approve) {
    const states = await getStates();
    notified = await notifyMatches(fs, r, stateName(states, r.stateCode));
    await ref.update({ notified });
  }
  return json({ ok: true, notified });
}
