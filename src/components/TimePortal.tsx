'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { SD_GENESIS_URL } from '@/lib/constants';

/** الرسالة قبل العبور إلى موقع الشركة */
const MESSAGE = 'يرجى التزام الهدوء، فأنت على وشك رؤية من أين يصنع المستقبل';
const WARP_MS = 3200;

/** الكواكب: لون · نصف القطر الأفقي والعمودي للمدار (نسبة من حجم البوابة) · المدة · ميل المدار */
const PLANETS = [
  { tone: 'gold', a: 0.62, b: 0.2, d: 9, tilt: -14, size: 0.11, ring: true },
  { tone: 'emerald', a: 0.54, b: 0.17, d: 6.5, tilt: 18, size: 0.08 },
  { tone: 'silver', a: 0.7, b: 0.24, d: 12, tilt: 6, size: 0.065 },
  { tone: 'red', a: 0.47, b: 0.14, d: 5, tilt: -30, size: 0.055 },
] as const;

function PortalArt({ mini = false }: { mini?: boolean }) {
  const planets = mini ? PLANETS.slice(0, 2) : PLANETS;
  return (
    <span className="qh-portal__stage" aria-hidden>
      <span className="qh-portal__glow" />
      {planets.map((p, i) => (
        <span
          key={i}
          className="qh-portal__orbit"
          style={
            {
              '--a': p.a,
              '--b': p.b,
              '--d': `${p.d}s`,
              '--tilt': `${p.tilt}deg`,
              '--ps': p.size,
              animationDelay: `${-i * 1.7}s`,
            } as CSSProperties
          }
        >
          <span className="qh-portal__ox" style={{ animationDelay: `${-i * 1.7}s` }}>
            <span className="qh-portal__oy" style={{ animationDelay: `${-i * 1.7 - p.d / 4}s` }}>
              <span className={`qh-portal__planet qh-portal__planet--${p.tone}`}>
                {'ring' in p && p.ring && <span className="qh-portal__planet-ring" />}
              </span>
            </span>
          </span>
        </span>
      ))}
      <span className="qh-portal__ring qh-portal__ring--metal" />
      <span className="qh-portal__ring qh-portal__ring--ticks" />
      <span className="qh-portal__vortex" />
      <span className="qh-portal__core">
        {/* شعار SD GENESIS الأصلي */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/sd-genesis-orb.png" alt="" width={192} height={192} loading="lazy" decoding="async" />
      </span>
    </span>
  );
}

/**
 * بوابة الزمن: آلة زمن دائرية — شعار SD GENESIS في المركز، حلقات معدنية وعلامات ساعة،
 * دوّامة ضوئية، وكواكب تدور حولها (تمر أمام البوابة وخلفها).
 * عند الضغط: مشهد عبور سينمائي مع الرسالة، ثم انتقال فعلي إلى موقع الشركة.
 * variant: full = البوابة الكبيرة أسفل «تطوير شركة أس دي جينيسس» · mini = النسخة المصغرة في الشريط العلوي.
 * كل الحركة transform/opacity فقط (لا إعادة رسم)، وتتبسط مع «تقليل الحركة».
 */
export default function TimePortal({ variant = 'full' }: { variant?: 'full' | 'mini' }) {
  const [warp, setWarp] = useState(false);
  const timer = useRef<number | null>(null);
  const mini = variant === 'mini';

  const go = useCallback(() => {
    window.location.assign(SD_GENESIS_URL);
  }, []);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // فتح في تبويب جديد بالمفاتيح المعتادة يبقى كما هو
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (warp) return;
    setWarp(true);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current = window.setTimeout(go, reduce ? 1600 : WARP_MS);
  };

  useEffect(() => {
    if (!warp) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [warp]);

  useEffect(() => {
    // عند الرجوع من موقع الشركة بزر «رجوع» تُستعاد الصفحة من الذاكرة: نغلق مشهد العبور
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setWarp(false);
    };
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pageshow', onShow);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  return (
    <>
      <a
        href={SD_GENESIS_URL}
        onClick={onClick}
        className={`qh-portal qh-portal--${variant}`}
        aria-label="بوابة الزمن — الانتقال إلى موقع شركة SD GENESIS"
      >
        <PortalArt mini={mini} />
        {!mini && <span className="qh-portal__label">بوابة الزمن</span>}
      </a>

      {warp &&
        createPortal(
          <div className="qh-warp" role="dialog" aria-modal="true" aria-label="بوابة الزمن">
            <span className="qh-warp__stars" aria-hidden />
            <span className="qh-warp__tunnel" aria-hidden />
            <span className="qh-portal qh-portal--warp" aria-hidden>
              <PortalArt />
            </span>
            <p className="qh-warp__msg" role="status">
              {MESSAGE}
            </p>
            <button type="button" className="qh-warp__skip" onClick={go}>
              العبور الآن
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}
