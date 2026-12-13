'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { loadFirebaseAuth } from '@/lib/firebase-client';

const MESSAGES: Record<string, string> = {
  banned: 'هذا الحساب موقوف. إن كان ذلك خطأً فتواصل معنا.',
  'auth/unauthorized-domain': 'نطاق الموقع غير مضاف في إعدادات Firebase (Authorized domains).',
  'auth/network-request-failed': 'تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.',
  'app/not-configured': 'تسجيل الدخول غير مُعدّ بعد على هذا الموقع.',
};

type FbUser = { getIdToken: () => Promise<string> };

/** تسجيل الدخول مع Google عبر Firebase: نافذة منبثقة، وإن مُنعت ننتقل لصفحة Google ونعود */
export default function GoogleButton({ next }: { next: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handled = useRef(false);

  async function finish(user: FbUser, signOutClient: () => Promise<void>) {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    const json = await res.json().catch(() => ({}));
    await signOutClient().catch(() => undefined);
    if (!res.ok || !json.ok) throw Object.assign(new Error(json.error ?? 'session'), { code: json.error === 'banned' ? 'banned' : 'session' });
    window.location.assign(next);
  }

  // العودة من صفحة Google (مسار إعادة التوجيه)
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    if (!sessionStorage.getItem('qh_google_redirect')) return;
    sessionStorage.removeItem('qh_google_redirect');
    setLoading(true);
    loadFirebaseAuth()
      .then(async ({ auth, m }) => {
        const result = await m.getRedirectResult(auth);
        if (result?.user) await finish(result.user, () => m.signOut(auth));
        else setLoading(false);
      })
      .catch((e: { code?: string }) => {
        setError(MESSAGES[e.code ?? ''] ?? 'تعذّر تسجيل الدخول. حاول مرة أخرى.');
        setLoading(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function start() {
    setLoading(true);
    setError('');
    try {
      const { auth, provider, m } = await loadFirebaseAuth();
      try {
        const cred = await m.signInWithPopup(auth, provider);
        await finish(cred.user, () => m.signOut(auth));
      } catch (e) {
        const code = (e as { code?: string }).code ?? '';
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          sessionStorage.setItem('qh_google_redirect', '1');
          await m.signInWithRedirect(auth, provider);
          return;
        }
        throw e;
      }
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError(MESSAGES[code] ?? 'تعذّر تسجيل الدخول. حاول مرة أخرى.');
      }
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-3">
      <button type="button" onClick={start} disabled={loading} className="btn-secondary min-h-[56px] w-full text-[17px]">
        {loading ? (
          <Loader2 size={20} className="animate-spin" aria-hidden />
        ) : (
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
            <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z" />
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
          </svg>
        )}
        المتابعة بحساب Google
      </button>
      {error && (
        <p role="alert" className="rounded-xl bg-brand-blush px-4 py-3 text-[15px] font-semibold text-brand-deep">
          {error}
        </p>
      )}
    </div>
  );
}
