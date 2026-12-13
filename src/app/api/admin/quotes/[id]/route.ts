import { z } from 'zod';
import { audit, fail, guardAdmin, json, readJson } from '@/lib/api';
import { db } from '@/lib/db';
import { C, fromSnap, type QuoteDoc } from '@/lib/models';
import { objectId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };
const body = z.object({ active: z.boolean() });

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');
  const fs = await db();
  const ref = fs.collection(C.quotes).doc(id);
  const q = fromSnap<QuoteDoc>(await ref.get());
  if (!q) return fail('غير موجود', 404);
  await ref.update(parsed.data);
  await audit(g.user, parsed.data.active ? 'إظهار نص' : 'إخفاء نص', q.text.slice(0, 40));
  return json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const { id } = await params;
  if (!objectId.safeParse(id).success) return fail('معرّف غير صالح');
  const fs = await db();
  const ref = fs.collection(C.quotes).doc(id);
  const q = fromSnap<QuoteDoc>(await ref.get());
  if (!q) return fail('غير موجود', 404);
  await ref.delete();
  await audit(g.user, 'حذف نص', q.text.slice(0, 40));
  return json({ ok: true });
}
