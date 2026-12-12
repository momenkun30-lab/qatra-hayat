'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import DropMark from './DropMark';

type Mode = 'full' | 'short' | 'done';
const KEY = 'qh_intro_seen_v1';
const SESSION_KEY = 'qh_intro_session';

/**
 * المقدمة السينمائية: 2.5 ثانية في أول زيارة، 0.8 ثانية بعدها، وزر تخطٍّ ظاهر دائماً.
 * تحترم إعداد «تقليل الحركة» عبر CSS.
 */
export default function Intro({ quote }: { quote: string }) {
  const [mode, setMode] = useState<Mode>('full');
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    let seen = false;
    let sameSession = false;
    try {
      // داخل نفس الجلسة لا تظهر المقدمة مرة أخرى عند العودة للرئيسية
      sameSession = window.sessionStorage.getItem(SESSION_KEY) === '1';
      window.sessionStorage.setItem(SESSION_KEY, '1');
      seen = window.localStorage.getItem(KEY) === '1';
      window.localStorage.setItem(KEY, '1');
    } catch {
      /* التخزين غير متاح */
    }
    if (sameSession) {
      setMode('done');
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const short = seen || reduced;
    if (short) setMode('short');
    const total = short ? 800 : 2500;
    const t1 = window.setTimeout(() => setLeaving(true), total);
    const t2 = window.setTimeout(() => setMode('done'), total + 450);
    document.documentElement.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      document.documentElement.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    if (mode === 'done') document.documentElement.style.overflow = '';
  }, [mode]);

  if (mode === 'done') return null;
  const words = quote.split(' ');
  const full = mode === 'full';

  return (
    <div
      role="dialog"
      aria-label="مقدمة قطرة حياة"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-paper ${leaving ? 'qh-out' : ''}`}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 m-auto h-[520px] w-[520px] animate-breathe rounded-full bg-[radial-gradient(circle,rgba(255,77,94,0.16),transparent_65%)]" />
      </div>

      <div className="relative flex flex-col items-center">
        <div className="relative">
          {full && (
            <span aria-hidden className="qh-ripple absolute inset-x-0 bottom-0 mx-auto h-24 w-24 rounded-full border-2 border-brand/30" />
          )}
          <div className={full ? 'qh-drop-fall' : 'qh-rise'}>
            <DropMark size={96} sunClassName={full ? 'qh-sun' : undefined} />
          </div>
        </div>

        <h1 className="qh-rise mt-6 text-[34px] font-bold tracking-tight text-ink" style={{ animationDelay: full ? '1.05s' : '0.1s' }}>
          قطرة حياة
        </h1>
        <p className="ltr qh-rise mt-1 text-[12px] font-semibold tracking-[0.35em] text-ink-soft" style={{ animationDelay: full ? '1.15s' : '0.15s' }}>
          QATRA HAYAT
        </p>

        {full && (
          <p className="mt-6 max-w-xs px-6 text-center text-[18px] leading-8 text-ink-soft">
            {words.map((w, i) => (
              <span key={i} className="qh-rise inline-block" style={{ animationDelay: `${1.3 + i * 0.07}s` }}>
                {w}&nbsp;
              </span>
            ))}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          setLeaving(true);
          window.setTimeout(() => setMode('done'), 300);
        }}
        className="btn-ghost absolute bottom-8 min-h-[44px] text-[15px]"
      >
        تخطٍّ
      </button>
    </div>
  );
}
