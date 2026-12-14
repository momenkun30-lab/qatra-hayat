'use client';

import { useEffect, useLayoutEffect, useState } from 'react';
import DropMark from './DropMark';
import SkipFrame from './SkipFrame';

type Mode = 'full' | 'short' | 'done';

/**
 * المقدمة القصيرة (للأجهزة التي لا تشغّل الافتتاحية ثلاثية الأبعاد): تظهر في كل زيارة،
 * بين الشريط العلوي والسفلي، مع «صدقة جارية» في الأعلى وزر التخطي في إطار أسفلها.
 * تحترم إعداد «تقليل الحركة» فتصبح أقصر.
 */
export default function Intro({ quote }: { quote: string }) {
  const [mode, setMode] = useState<Mode>('full');
  const [leaving, setLeaving] = useState(false);

  useLayoutEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) setMode('short');
    const total = reduced ? 1200 : 2800;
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

  const skip = () => {
    setLeaving(true);
    window.setTimeout(() => setMode('done'), 300);
  };

  return (
    <div role="dialog" aria-label="مقدمة قطرة حياة" className={`qh-stage flex flex-col items-center bg-paper ${leaving ? 'qh-out' : ''}`}>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 m-auto h-[520px] w-[520px] animate-breathe rounded-full bg-[radial-gradient(circle,rgba(255,77,94,0.16),transparent_65%)]" />
      </div>

      {/* صدقة جارية */}
      <div className="relative z-[1] flex w-full justify-center px-4 pt-6 sm:pt-8">
        <h2 className="qh-intro-title qh-intro-title--light sdg-wave sdg-wave--deep">صدقة جارية</h2>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center">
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

      {/* FROM SD GENESIS فوق زر التخطي */}
      <div className="pointer-events-none relative z-[1] flex w-full justify-center px-4 pt-3">
        <p dir="ltr" className="qh-intro-from qh-intro-title--light sdg-wave sdg-wave--deep">FROM SD GENESIS</p>
      </div>

      {/* زر التخطي داخل الإطار، في المنتصف */}
      <div className="relative z-[1] flex w-full justify-center px-4 pb-5 pt-3 sm:pb-7">
        <SkipFrame onSkip={skip} />
      </div>
    </div>
  );
}
