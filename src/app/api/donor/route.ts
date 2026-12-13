import { NextResponse } from 'next/server';
import { fail, guardUser, json, readJson, zodFields } from '@/lib/api';
import { db } from '@/lib/db';
import { adminAuth } from '@/lib/firebase-admin';
import { C, fromSnap, type DonorDoc } from '@/lib/models';
import { donorSchema, type DonorInput } from '@/lib/validation';
import { SESSION_COOKIE } from '@/lib/auth';
import { deleteDonorData } from '@/lib/donors';

type Validated = { ok: false; res: NextResponse } | { ok: true; data: DonorInput };

async function validate(req: Request): Promise<Validated> {
  const parsed = donorSchema.safeParse(await readJson(req));
  if (!parsed.success) return { ok: false, res: fail('راجع الحقول المظللة', 422, zodFields(parsed.error)) };
  const fs = await db();
  const state = await fs.collection(C.states).doc(parsed.data.stateCode).get();
  if (!state.exists || state.get('active') !== true) {
    return { ok: false, res: fail('اختر ولاية صحيحة', 422, { stateCode: 'اختر ولاية صحيحة' }) };
  }
  return { ok: true, data: parsed.data };
}

const PHONE_TAKEN = { phone: 'هذا الرقم مسجّل لمتبرع آخر. إن كان رقمك فتواصل معنا.' };
class Conflict extends Error {
  constructor(public kind: 'exists' | 'phone') {
    super(kind);
  }
}

/** إنشاء ملف متبرع — حساب واحد = متبرع واحد، ورقم واحد = متبرع واحد (مضمون داخل معاملة) */
export async function POST(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const v = await validate(req);
  if (!v.ok) return v.res;

  const fs = await db();
  const uid = g.user._id;
  const donorRef = fs.collection(C.donors).doc(uid);
  const phoneRef = fs.collection(C.phones).doc(v.data.phone);
  const now = new Date();
  try {
    await fs.runTransaction(async (tx) => {
      const [donor, phone] = await Promise.all([tx.get(donorRef), tx.get(phoneRef)]);
      if (donor.exists) throw new Conflict('exists');
      if (phone.exists && phone.get('uid') !== uid) throw new Conflict('phone');
      tx.set(phoneRef, { uid });
      tx.set(donorRef, {
        ...v.data,
        userId: uid,
        phoneConsentAt: now,
        visible: true,
        suspended: false,
        suspendedReason: '',
        lastDonationAt: null,
        lastDonationType: null,
        unavailableUntil: null,
        awaitingConfirm: false,
        availableNotifiedAt: null,
        lastConfirmedAt: now,
        confirmedDonations: 0,
        lastConfirmedDonationAt: null,
        createdAt: now,
        updatedAt: now,
      });
    });
  } catch (e) {
    if (e instanceof Conflict) return e.kind === 'exists' ? fail('لديك ملف متبرع بالفعل', 409) : fail('الرقم مستخدم', 409, PHONE_TAKEN);
    throw e;
  }
  return json({ ok: true }, 201);
}

export async function PATCH(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const v = await validate(req);
  if (!v.ok) return v.res;

  const fs = await db();
  const uid = g.user._id;
  const donorRef = fs.collection(C.donors).doc(uid);
  try {
    const found = await fs.runTransaction(async (tx) => {
      const donor = fromSnap<DonorDoc>(await tx.get(donorRef));
      if (!donor) return false;
      const now = new Date();
      // تغيير الجنس قد يغيّر فترة الراحة لاحقاً فقط، لا نعيد حسابها بأثر رجعي
      const phoneChanged = v.data.phone !== donor.phone;
      if (phoneChanged) {
        const newPhoneRef = fs.collection(C.phones).doc(v.data.phone);
        const taken = await tx.get(newPhoneRef);
        if (taken.exists && taken.get('uid') !== uid) throw new Conflict('phone');
        tx.delete(fs.collection(C.phones).doc(donor.phone));
        tx.set(newPhoneRef, { uid });
      }
      tx.update(donorRef, { ...v.data, lastConfirmedAt: now, updatedAt: now, ...(phoneChanged ? { phoneConsentAt: now } : {}) });
      return true;
    });
    if (!found) return fail('لا يوجد ملف متبرع', 404);
  } catch (e) {
    if (e instanceof Conflict) return fail('الرقم مستخدم', 409, PHONE_TAKEN);
    throw e;
  }
  return json({ ok: true });
}

/** حذف نهائي للحساب وكل بياناته الشخصية (بما فيها حساب Firebase Auth) */
export async function DELETE(req: Request) {
  const g = await guardUser(req);
  if (g.res) return g.res;
  const fs = await db();
  const uid = g.user._id;
  await deleteDonorData(uid);
  await fs.collection(C.users).doc(uid).delete();
  await adminAuth()
    .deleteUser(uid)
    .catch(() => undefined);
  const res = json({ ok: true });
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}
