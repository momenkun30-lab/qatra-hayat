import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { State } from '@/lib/models';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({
  active: z.boolean().optional(),
  neighbors: z.array(z.string().regex(/^[A-Z]{2}$/)).max(17).optional(),
});

/** تعديل ولاية: التفعيل وخريطة التجاور (تُحفظ متماثلة في الاتجاهين) */
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  const code = id.toUpperCase();
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  const state = await State.findOne({ code });
  if (!state) return fail('غير موجود', 404);

  if (parsed.data.active !== undefined) state.active = parsed.data.active;

  if (parsed.data.neighbors) {
    const valid = new Set((await State.find().select('code').lean()).map((s) => s.code));
    const next = [...new Set(parsed.data.neighbors)].filter((c) => c !== code && valid.has(c));
    state.neighbors = next;
    await State.updateMany({ code: { $nin: next } }, { $pull: { neighbors: code } });
    await State.updateMany({ code: { $in: next } }, { $addToSet: { neighbors: code } });
  }
  await state.save();
  await audit(g.user, 'تعديل ولاية', state.nameAr);
  return json({ ok: true });
}
