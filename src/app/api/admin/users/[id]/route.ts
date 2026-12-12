import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { Donor, User } from '@/lib/models';
import { objectId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({ role: z.enum(['user', 'admin']).optional(), banned: z.boolean().optional() });

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  if (String(g.user._id) === id) return fail('لا يمكنك تعديل صلاحيات حسابك', 400);
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success || (parsed.data.role === undefined && parsed.data.banned === undefined)) return fail('طلب غير صالح');

  const user = await User.findByIdAndUpdate(id, parsed.data, { new: true }).select('email');
  if (!user) return fail('غير موجود', 404);

  if (parsed.data.banned !== undefined) {
    await Donor.updateOne(
      { userId: id },
      parsed.data.banned ? { suspended: true, suspendedReason: 'banned' } : { suspended: false, suspendedReason: '' },
    );
  }
  const action = parsed.data.role ? (parsed.data.role === 'admin' ? 'ترقية لمدير' : 'إزالة صلاحية مدير') : parsed.data.banned ? 'حظر حساب' : 'رفع حظر';
  await audit(g.user, action, user.email);
  return json({ ok: true });
}
