'use client';

import { useRef, useState } from 'react';
import { Eye, Loader2, MessageCircle, Phone } from 'lucide-react';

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

type Revealed = { phone: string; display: string; whatsapp: string };

export default function RevealPhone({ donorId, bloodType, neededIn }: { donorId: string; bloodType: string; neededIn: string }) {
  const [state, setState] = useState<'idle' | 'verifying' | 'loading' | 'done' | 'error'>('idle');
  const [data, setData] = useState<Revealed | null>(null);
  const [error, setError] = useState('');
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
      if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر عرض الرقم');
      const message = `السلام عليكم، وجدت رقمك في منصة قطرة حياة. نحتاج متبرعاً بفصيلة ${bloodType} في ${neededIn}. هل يمكنك المساعدة؟ جزاك الله خيراً.`;
      setData({
        phone: json.phone,
        display: json.display,
        whatsapp: `https://wa.me/${String(json.phone).replace('+', '')}?text=${encodeURIComponent(message)}`,
      });
      setState('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر عرض الرقم');
      setState('error');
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
    return (
      <div className="grid gap-3 rounded-2xl border border-ok/20 bg-ok-soft/60 p-4">
        <p className="ltr text-center text-[22px] font-bold tracking-wide text-ink">{data.display}</p>
        <div className="grid grid-cols-2 gap-2.5">
          <a href={`tel:${data.phone}`} className="btn-primary">
            <Phone size={18} aria-hidden />
            اتصال
          </a>
          <a href={data.whatsapp} target="_blank" rel="noopener noreferrer" className="btn-ok">
            <MessageCircle size={18} aria-hidden />
            واتساب
          </a>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button type="button" onClick={start} disabled={state === 'loading' || state === 'verifying'} className="btn-secondary w-full">
        {state === 'loading' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Eye size={18} aria-hidden />}
        {state === 'verifying' ? 'لحظة للتحقق…' : 'إظهار رقم الهاتف'}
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
