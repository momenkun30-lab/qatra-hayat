import webpush from 'web-push';

/**
 * إشعارات الهاتف عبر Web Push (معيار المتصفحات، بدون مزوّد خارجي أو رسوم).
 * المفاتيح في Vercel: NEXT_PUBLIC_VAPID_PUBLIC_KEY · VAPID_PRIVATE_KEY (سري) · VAPID_SUBJECT (اختياري).
 * إن لم تُضبط المفاتيح تتعطل الإشعارات بهدوء وتبقى بقية الطلبات تعمل.
 */
let configured: boolean | null = null;

export function pushEnabled(): boolean {
  if (configured !== null) return configured;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return (configured = false);
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:sdgenesis1@gmail.com', pub, priv);
    configured = true;
  } catch {
    configured = false;
  }
  return configured;
}

export type PushPayload = { title: string; body: string; url: string; tag: string };
export type PushTarget = { endpoint: string; p256dh: string; auth: string };

/** يرسل إشعاراً واحداً. gone = الاشتراك انتهى (أُلغي من الجهاز) ويجب حذفه */
export async function sendPush(target: PushTarget, payload: PushPayload): Promise<{ ok: boolean; gone: boolean }> {
  if (!pushEnabled()) return { ok: false, gone: false };
  try {
    await webpush.sendNotification(
      { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth } },
      JSON.stringify(payload),
      { TTL: 6 * 60 * 60, urgency: 'high' },
    );
    return { ok: true, gone: false };
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    return { ok: false, gone: code === 404 || code === 410 };
  }
}
