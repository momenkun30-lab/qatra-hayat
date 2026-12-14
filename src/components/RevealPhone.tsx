'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Eye, Loader2, Mail, MessageCircle, Phone } from 'lucide-react';
import { buildDonorMessage, loadSeeker } from '@/lib/seeker';

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: { sitekey: string; callback: (t: string) => void; 'error-callback'?: () => void; language?: string }) => string;
      remove: (id: string) => void;
    };
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('turnstile'));
    document.head.appendChild(s);
  });
}

type Line = { phone: string; display: string };
type Revealed = { lines: Line[]; email: string; message: string; complete: boolean };

/** نص بلا رموز تنسيق واتساب (للبريد والعرض) */
const plain = (m: string) => m.replace(/\*([^*\n]+)\*/g, '$1').replace(/(^|\s)_([^_\n]+)_/g, '$1$2');

const waLink = (e164: string, message: string) => `https://wa.me/${e164.replace('+', '')}?text=${encodeURIComponent(message)}`;

/** يكشف رقمي المتبرع وبريده (بموافقته) ويجهّز رسالة كاملة من تفاصيل الباحث المحفوظة على جهازه */
export default function RevealPhone({ donorId, bloodType, neededIn, city }: { donorId: string; bloodType: string; neededIn: string; city?: string }) {
  const [state, setState] = useState<'idle' | 'verifying' | 'loading' | 'done' | 'error'>('idle');
  const [data, setData] = useState<Revealed | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  async function request(token?: string) {
    setState('loading');
    try {
      const res = await fetch('/api/reveal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donorId, token }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر عرض بيانات التواصل');
      const details = loadSeeker();
      const lines: Line[] = [{ phone: String(json.phone), display: String(json.display) }];
      if (json.phone2) lines.push({ phone: String(json.phone2), display: String(json.display2) });
      setData({
        lines,
        email: String(json.email ?? ''),
        message: buildDonorMessage({ stateName: neededIn, bloodType, details, city }),
        complete: Boolean(details),
      });
      setState('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر عرض بيانات التواصل');
      setState('error');
    }
  }

  async function copy() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('تعذّر النسخ تلقائياً، حدّد نص الرسالة وانسخه');
    }
  }

  async function start() {
    setError('');
    if (!SITE_KEY) return request();
    setState('verifying');
    try {
      await loadTurnstile();
      if (!box.current || !window.turnstile) throw new Error('turnstile');
      window.turnstile.render(box.current, {
        sitekey: SITE_KEY,
        language: 'ar',
        callback: (token) => request(token),
        'error-callback': () => {
          setError('تعذّر التحقق، حاول مرة أخرى');
          setState('error');
        },
      });
    } catch {
      setError('تعذّر التحقق، تأكد من الاتصال وحاول مرة أخرى');
      setState('error');
    }
  }

  if (state === 'done' && data) {
    const subject = `نداء للتبرع بالدم — فصيلة ${bloodType}`;
    return (
      <div className="grid min-w-0 gap-4 rounded-2xl border border-ok/20 bg-ok-soft/60 p-4">
        {data.lines.map((l, i) => (
          <div key={l.phone} className="grid gap-2">
            <p className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-ink-soft">{i === 0 ? 'الرقم الأول' : 'الرقم الثاني'}</span>
              <span className="ltr text-[20px] font-bold tracking-wide text-ink">{l.display}</span>
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <a href={`tel:${l.phone}`} className="btn-primary min-h-[46px]">
                <Phone size={18} aria-hidden />
                اتصال
              </a>
              <a href={waLink(l.phone, data.message)} target="_blank" rel="noopener noreferrer" className="btn-ok min-h-[46px]">
                <MessageCircle size={18} aria-hidden />
                واتساب
              </a>
            </div>
          </div>
        ))}

        {data.email && (
          <a
            href={`mailto:${data.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plain(data.message))}`}
            className="btn-secondary min-h-[46px] min-w-0 justify-between gap-3"
          >
            <span className="flex shrink-0 items-center gap-2 whitespace-nowrap">
              <Mail size={18} aria-hidden />
              مراسلة بالبريد
            </span>
            <span className="ltr min-w-0 truncate text-[14px] text-ink-soft">{data.email}</span>
          </a>
        )}

        <details className="qh-msg rounded-xl border border-line bg-white" open>
          <summary className="cursor-pointer px-4 py-3 text-[15px] font-bold">الرسالة الجاهزة للمتبرع</summary>
          <pre className="qh-msg__body">{plain(data.message)}</pre>
          <div className="border-t border-line p-3">
            <button type="button" onClick={copy} className="btn-ghost min-h-[44px] w-full text-[15px]">
              {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
              {copied ? 'تم نسخ الرسالة' : 'نسخ الرسالة'}
            </button>
          </div>
        </details>

        {!data.complete && (
          <p className="text-[13px] leading-6 text-ink-soft">
            لتكون الرسالة كاملة بالمستشفى وموقع بنك الدم واسم المريض والكمية،{' '}
            <Link href="/search" className="font-semibold text-brand underline-offset-4 hover:underline">
              أكمل تفاصيل الحالة
            </Link>{' '}
            ثم ابحث من جديد.
          </p>
        )}
        {error && <p role="alert" className="error-text text-center">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <button type="button" onClick={start} disabled={state === 'loading' || state === 'verifying'} className="btn-secondary w-full">
        {state === 'loading' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Eye size={18} aria-hidden />}
        {state === 'verifying' ? 'لحظة للتحقق…' : 'إظهار بيانات التواصل والرسالة'}
      </button>
      <div ref={box} className="mt-2 flex justify-center empty:hidden" />
      {error && (
        <p role="alert" className="error-text text-center">
          {error}
        </p>
      )}
    </div>
  );
}
