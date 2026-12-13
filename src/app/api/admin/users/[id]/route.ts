import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { adminAuth } from '@/lib/firebase-admin';
import { C, fromSnap, type UserDoc } from '@/lib/models';
import { objectId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({ role: z.enum(['user', 'admin']).optional(), banned: z.boolean().optional() });

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  if (g.user._id === id) return fail('لا يمكنك تعديل صلاحيات حسابك', 400);
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success || (parsed.data.role === undefined && parsed.data.banned === undefined)) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.users).doc(id);
  const user = fromSnap<UserDoc>(await ref.get());
  if (!user) return fail('غير موجود', 404);
  await ref.update(parsed.data);

  if (parsed.data.banned !== undefined) {
    const donorRef = fs.collection(C.donors).doc(id);
    if ((await donorRef.get()).exists) {
      await donorRef.update(
        parsed.data.banned ? { suspended: true, suspendedReason: 'banned' } : { suspended: false, suspendedReason: '' },
      );
    }
    // الحظر يُنهي كل جلسات الحساب فوراً
    if (parsed.data.banned) await adminAuth().revokeRefreshTokens(id).catch(() => undefined);
  }
  const action = parsed.data.role ? (parsed.data.role === 'admin' ? 'ترقية لمدير' : 'إزالة صلاحية مدير') : parsed.data.banned ? 'حظر حساب' : 'رفع حظر';
  await audit(g.user, action, user.email);
  return json({ ok: true });
}
