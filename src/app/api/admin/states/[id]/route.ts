import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, list, type StateDoc } from '@/lib/models';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({
  active: z.boolean().optional(),
  neighbors: z.array(z.string().regex(/^[A-Z]{2}$/)).max(17).optional(),
});

/** تعديل ولاية: التفعيل وخريطة التجاور (تُحفظ متماثلة في الاتجاهين) */
export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const code = (await params).id.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return fail('ولاية غير صالحة');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success || (parsed.data.active === undefined && !parsed.data.neighbors)) return fail('طلب غير صالح');

  const fs = await db();
  const ref = fs.collection(C.states).doc(code);
  const state = fromSnap<StateDoc>(await ref.get());
  if (!state) return fail('غير موجود', 404);

  const batch = fs.batch();
  const update: Partial<StateDoc> = {};
  if (parsed.data.active !== undefined) update.active = parsed.data.active;
  if (parsed.data.neighbors) {
    const all = await list<StateDoc>(fs.collection(C.states));
    const valid = new Set(all.map((s) => s.code));
    const next = [...new Set(parsed.data.neighbors)].filter((c) => c !== code && valid.has(c));
    update.neighbors = next;
    for (const s of all) {
      if (s.code === code) continue;
      const sRef = fs.collection(C.states).doc(s.code);
      batch.update(sRef, { neighbors: next.includes(s.code) ? FieldValue.arrayUnion(code) : FieldValue.arrayRemove(code) });
    }
  }
  batch.update(ref, update);
  await batch.commit();
  await audit(g.user, 'تعديل ولاية', state.nameAr);
  return json({ ok: true });
}
