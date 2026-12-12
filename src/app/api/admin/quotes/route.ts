import { audit, fail, guardAdmin, json, readJson, zodFields } from '@/lib/api';
import { Quote } from '@/lib/models';
import { quoteSchema } from '@/lib/validation';

export async function POST(req: Request) {
  const g = await guardAdmin(req);
  if (g.res) return g.res;
  const parsed = quoteSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail('راجع الحقول', 422, zodFields(parsed.error));
  await Quote.create(parsed.data);
  await audit(g.user, 'إضافة نص', parsed.data.text.slice(0, 40));
  return json({ ok: true }, 201);
}
