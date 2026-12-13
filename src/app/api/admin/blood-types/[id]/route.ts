import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C } from '@/lib/models';
import { BLOOD_TYPES } from '@/lib/constants';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({ active: z.boolean().optional(), note: z.string().trim().max(200).optional() });

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const code = decodeURIComponent((await params).id);
  if (!(BLOOD_TYPES as readonly string[]).includes(code)) return fail('فصيلة غير صالحة');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const fs = await db();
  if (parsed.data.active === false) {
    const active = await fs.collection(C.bloodTypes).where('active', '==', true).count().get();
    if (active.data().count <= 1) return fail('يجب أن تبقى فصيلة واحدة مفعّلة على الأقل');
  }
  const ref = fs.collection(C.bloodTypes).doc(code);
  if (!(await ref.get()).exists) return fail('غير موجود', 404);
  await ref.update(parsed.data);
  await audit(g.user, parsed.data.active === false ? 'إخفاء فصيلة' : 'تعديل فصيلة', code);
  return json({ ok: true });
}
