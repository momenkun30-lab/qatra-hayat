import type { NextResponse } from 'next/server';
import { fail, guardUser, json, readJson, zodFields } from '@/lib/api';
import { Donation, Donor, Report, RevealLog, State, User } from '@/lib/models';
import { donorSchema, type DonorInput } from '@/lib/validation';

type Validated = { ok: false; res: NextResponse } | { ok: true; data: DonorInput };

async function validate(req: Request): Promise<Validated> {
  const parsed = donorSchema.safeParse(await readJson(req));
  if (!parsed.success) return { ok: false, res: fail('راجع الحقول المظللة', 422, zodFields(parsed.error)) };
  const state = await State.exists({ code: parsed.data.stateCode, active: true });
  if (!state) return { ok: false, res: fail('اختر ولاية صحيحة', 422, { stateCode: 'اختر ولاية صحيحة' }) };
  return { ok: true, data: parsed.data };
}

const PHONE_TAKEN = { phone: 'هذا الرقم مسجّل لمتبرع آخر. إن كان رقمك فتواصل معنا.' };

/** إنشاء ملف متبرع — حساب Google واحد = متبرع واحد، ورقم واحد = متبرع واحد */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const v = await validate(req);
  if (!v.ok) return v.res;

  if (await Donor.exists({ userId: g.user._id })) return fail('لديك ملف متبرع بالفعل', 409);
  if (await Donor.exists({ phone: v.data.phone })) return fail('الرقم مستخدم', 409, PHONE_TAKEN);

  try {
    await Donor.create({
      ...v.data,
      userId: g.user._id,
      phoneConsentAt: new Date(),
      visible: true,
      lastConfirmedAt: new Date(),
    });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return fail('الرقم مستخدم', 409, PHONE_TAKEN);
    throw e;
  }
  return json({ ok: true }, 201);
}

export async function PATCH(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const v = await validate(req);
  if (!v.ok) return v.res;

  const donor = await Donor.findOne({ userId: g.user._id });
  if (!donor) return fail('لا يوجد ملف متبرع', 404);
  if (v.data.phone !== donor.phone && (await Donor.exists({ phone: v.data.phone, _id: { $ne: donor._id } }))) {
    return fail('الرقم مستخدم', 409, PHONE_TAKEN);
  }

  // تغيير الجنس قد يغيّر فترة الراحة لاحقاً فقط، لا نعيد حسابها بأثر رجعي
  const phoneChanged = v.data.phone !== donor.phone;
  donor.set({ ...v.data, lastConfirmedAt: new Date() });
  if (phoneChanged) donor.set('phoneConsentAt', new Date());
  try {
    await donor.save();
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return fail('الرقم مستخدم', 409, PHONE_TAKEN);
    throw e;
  }
  return json({ ok: true });
}

/** حذف نهائي للحساب وكل بياناته الشخصية */
export async function DELETE(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const donor = await Donor.findOne({ userId: g.user._id }).select('_id').lean();
  if (donor) {
    await Promise.all([
      Report.deleteMany({ donorId: donor._id }),
      RevealLog.deleteMany({ donorId: donor._id }),
      Donation.deleteMany({ donorId: donor._id }),
      Donor.deleteOne({ _id: donor._id }),
    ]);
  }
  await User.deleteOne({ _id: g.user._id });
  return json({ ok: true });
}
