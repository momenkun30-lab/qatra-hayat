import { NextResponse } from 'next/server';
import { z } from 'zod';
import { fail, isSameOrigin, readJson } from '@/lib/api';
import { adminAuth } from '@/lib/firebase-admin';
import { db } from '@/lib/db';
import { C, fromSnap, type UserDoc } from '@/lib/models';
import { SESSION_COOKIE, SESSION_MS, adminEmails } from '@/lib/auth';

const body = z.object({ idToken: z.string().min(100).max(8000) });

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

/** إنشاء الجلسة بعد تسجيل الدخول مع Google عبر Firebase */
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail('طلب غير مسموح', 403);
  const parsed = body.safeParse(await readJson(req));
  if (!parsed.success) return fail('طلب غير صالح');

  let decoded;
  try {
    decoded = await adminAuth().verifyIdToken(parsed.data.idToken, true);
  } catch {
    return fail('انتهت صلاحية تسجيل الدخول، حاول مرة أخرى', 401);
  }
  // رمز حديث فقط (تسجيل دخول خلال آخر 5 دقائق) وبحساب Google موثَّق البريد
  if (Date.now() / 1000 - decoded.auth_time > 5 * 60) return fail('أعد تسجيل الدخول', 401);
  if (decoded.firebase?.sign_in_provider !== 'google.com' || !decoded.email || decoded.email_verified !== true) {
    return fail('سجّل الدخول بحساب Google موثَّق', 403);
  }

  const fs = await db();
  const ref = fs.collection(C.users).doc(decoded.uid);
  const email = decoded.email.toLowerCase();
  const isAdmin = adminEmails().includes(email);
  const now = new Date();
  const existing = fromSnap<UserDoc>(await ref.get());
  if (existing?.banned) return fail('banned', 403);

  if (!existing) {
    await ref.set({
      email,
      name: (decoded.name as string | undefined) ?? '',
      image: (decoded.picture as string | undefined) ?? '',
      role: isAdmin ? 'admin' : 'user',
      banned: false,
      createdAt: now,
      lastLoginAt: now,
    });
  } else {
    await ref.update({
      email,
      name: (decoded.name as string | undefined) ?? existing.name,
      image: (decoded.picture as string | undefined) ?? existing.image,
      lastLoginAt: now,
      ...(isAdmin ? { role: 'admin' } : {}),
    });
  }

  const session = await adminAuth().createSessionCookie(parsed.data.idToken, { expiresIn: SESSION_MS });
  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  res.cookies.set(SESSION_COOKIE, session, cookieOptions(SESSION_MS / 1000));
  return res;
}

/** تسجيل الخروج: حذف الكوكي وإلغاء جلسات الحساب في Firebase */
export async function DELETE(req: Request) {
  if (!isSameOrigin(req)) return fail('طلب غير مسموح', 403);
  const token = req.headers.get('cookie')?.match(/(?:^|;\s*)__session=([^;]+)/)?.[1];
  if (token) {
    try {
      const decoded = await adminAuth().verifySessionCookie(decodeURIComponent(token));
      await adminAuth().revokeRefreshTokens(decoded.sub);
    } catch {
      // الجلسة منتهية أصلاً
    }
  }
  const res = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  res.cookies.set(SESSION_COOKIE, '', cookieOptions(0));
  return res;
}
