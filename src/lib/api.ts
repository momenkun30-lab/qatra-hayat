import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';
import { currentAdmin, currentUser } from './auth';
import { C, type UserDoc } from './models';
import { firestore } from './firebase-admin';

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function fail(message: string, status = 400, fields?: Record<string, string>) {
  return json({ ok: false, error: message, fields }, status);
}

export function zodFields(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** حماية CSRF: الطلبات المعدِّلة يجب أن تأتي من نفس الموقع */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  return (fwd ? fwd.split(',')[0] : req.headers.get('x-real-ip') ?? '').trim() || '0.0.0.0';
}

export function hashIp(ip: string): string {
  return createHash('sha256')
    .update(`${ip}:${process.env.APP_SECRET ?? process.env.NEXTAUTH_SECRET ?? 'qatra'}`)
    .digest('hex')
    .slice(0, 40);
}

export async function readJson<T = unknown>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

type Guard = { user: UserDoc; res?: undefined } | { user?: undefined; res: NextResponse };

export async function guardUser(req: Request): Promise<Guard> {
  if (!isSameOrigin(req)) return { res: fail('طلب غير مسموح', 403) };
  const user = await currentUser();
  if (!user) return { res: fail('سجّل الدخول أولاً', 401) };
  return { user };
}

export async function guardAdmin(req: Request): Promise<Guard> {
  if (!isSameOrigin(req)) return { res: fail('طلب غير مسموح', 403) };
  const user = await currentAdmin();
  if (!user) return { res: fail('غير موجود', 404) };
  return { user };
}

export async function audit(admin: UserDoc, action: string, target = '') {
  await firestore()
    .collection(C.audit)
    .add({ adminEmail: admin.email, action, target, createdAt: new Date() })
    .catch(() => undefined);
}

/** التحقق من Cloudflare Turnstile إن كان مفعّلاً */
export async function verifyTurnstile(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== 'string' || !token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: ip });
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const data = (await r.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
