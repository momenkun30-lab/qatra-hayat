'use client';

import { useEffect, useState } from 'react';
import { BellOff, BellRing, Loader2 } from 'lucide-react';

type State = 'loading' | 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on';

function keyBytes(base64url: string): Uint8Array {
  const pad = '='.repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function registration(): Promise<ServiceWorkerRegistration> {
  return (await navigator.serviceWorker.getRegistration('/')) ?? navigator.serviceWorker.register('/sw.js');
}

/**
 * تفعيل إشعارات طلبات الدم على هذا الجهاز.
 * آيفون: تعمل فقط بعد «إضافة إلى الشاشة الرئيسية» (iOS 16.4 فأحدث)، فنوضح ذلك بدل زر لا يعمل.
 */
export default function PushToggle({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>('loading');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        setState(ios && !standalone ? 'ios-install' : 'unsupported');
        return;
      }
      if (Notification.permission === 'denied') return setState('denied');
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? 'on' : 'off');
    })().catch(() => setState('unsupported'));
  }, []);

  async function enable() {
    setBusy(true);
    setError('');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        setState(perm === 'denied' ? 'denied' : 'off');
        return;
      }
      const reg = await registration();
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) as BufferSource });
      const res = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sub.toJSON()) });
      if (!res.ok) throw new Error();
      setState('on');
    } catch {
      setError('تعذّر تفعيل الإشعارات على هذا الجهاز. حاول مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/push', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => undefined);
        await sub.unsubscribe();
      }
      setState('off');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card p-5" aria-labelledby="push-title">
      <h2 id="push-title" className="flex items-center gap-2 text-[18px] font-bold">
        <BellRing size={20} className="text-brand" aria-hidden />
        إشعارات طلبات الدم
      </h2>
      <p className="mt-1 text-[15px] leading-7 text-ink-soft">
        يصلك إشعار على هذا الجهاز عندما يُنشر طلب لفصيلة دمك في ولايتك، وأنت متاح للتبرع.
      </p>
      <div className="mt-4">
        {state === 'loading' && <Loader2 size={20} className="animate-spin text-ink-soft" aria-label="جارٍ التحميل" />}
        {state === 'off' && (
          <button type="button" disabled={busy} onClick={enable} className="btn-primary">
            {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <BellRing size={18} aria-hidden />}
            فعّل الإشعارات
          </button>
        )}
        {state === 'on' && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="badge bg-ok-soft text-ok">مفعّلة على هذا الجهاز</span>
            <button type="button" disabled={busy} onClick={disable} className="btn-ghost min-h-[40px] text-[15px]">
              <BellOff size={16} aria-hidden />
              إيقاف
            </button>
          </div>
        )}
        {state === 'denied' && <p className="text-[15px] text-brand-deep">الإشعارات محظورة لهذا الموقع. فعّلها من إعدادات المتصفح ثم أعد فتح الصفحة.</p>}
        {state === 'ios-install' && (
          <p className="text-[15px] leading-7 text-ink-soft">
            على آيفون: اضغط زر المشاركة في Safari ثم «إضافة إلى الشاشة الرئيسية»، وافتح قطرة حياة من أيقونتها لتفعيل الإشعارات.
          </p>
        )}
        {state === 'unsupported' && <p className="text-[15px] text-ink-soft">هذا المتصفح لا يدعم الإشعارات. جرّب Chrome.</p>}
        {error && <p className="error-text">{error}</p>}
      </div>
    </section>
  );
}
