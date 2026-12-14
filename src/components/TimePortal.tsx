'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { SD_GENESIS_URL } from '@/lib/constants';
import { createWarp, WARP_TIMING } from './portal/space';

/** الرسالة قبل العبور إلى موقع الشركة */
const MESSAGE = 'يرجى التزام الهدوء، فأنت على وشك رؤية من أين يصنع المستقبل';

/** الكواكب: لون · نصف قطر المدار الأفقي والعمودي (نسبة من حجم البوابة) · مدة الدورة · ميل المدار · الحجم */
type Planet = { tone: string; a: number; b: number; d: number; tilt: number; size: number; ring?: boolean };
const PLANETS: Planet[] = [
  { tone: 'gold', a: 0.7, b: 0.24, d: 16, tilt: -14, size: 0.17, ring: true },
  { tone: 'violet', a: 0.62, b: 0.2, d: 11, tilt: 20, size: 0.13 },
  { tone: 'cyan', a: 0.74, b: 0.3, d: 20, tilt: 6, size: 0.12, ring: true },
  { tone: 'emerald', a: 0.56, b: 0.16, d: 8.5, tilt: -32, size: 0.11 },
  { tone: 'magenta', a: 0.68, b: 0.27, d: 13.5, tilt: 38, size: 0.095 },
  { tone: 'red', a: 0.52, b: 0.14, d: 6.5, tilt: -6, size: 0.085 },
  { tone: 'aurora', a: 0.72, b: 0.18, d: 18, tilt: -40, size: 0.14 },
  { tone: 'silver', a: 0.6, b: 0.22, d: 9.5, tilt: 52, size: 0.07 },
  { tone: 'sun', a: 0.66, b: 0.12, d: 24, tilt: 12, size: 0.06 },
];
const MINI_PLANETS: Planet[] = [
  { tone: 'gold', a: 0.62, b: 0.2, d: 9, tilt: -14, size: 0.11, ring: true },
  { tone: 'emerald', a: 0.54, b: 0.17, d: 6.5, tilt: 18, size: 0.08 },
];

function PortalArt({ mini = false }: { mini?: boolean }) {
  const planets = mini ? MINI_PLANETS : PLANETS;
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
                {p.ring && <span className="qh-portal__planet-ring" />}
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

/** مشهد العبور: فضاء ← قراءة الرسالة ← سفر عبر الزمن ← ضوء أبيض ناصع ← موقع الشركة */
function WarpScene({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'read' | 'warp' | 'flash'>('read');
  const timers = useRef<number[]>([]);

  const flashThenGo = useCallback((delay: number) => {
    setPhase('flash');
    timers.current.push(window.setTimeout(onDone, delay));
  }, [onDone]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stop: (() => void) | undefined;
    if (canvas.current) stop = createWarp(canvas.current, reduced);
    const T = timers.current;
    if (reduced) {
      // بلا حركة: الرسالة 3.5 ثانية ثم ضوء أبيض هادئ
      T.push(window.setTimeout(() => flashThenGo(700), 3500));
    } else {
      T.push(window.setTimeout(() => setPhase('warp'), WARP_TIMING.warp * 1000));
      T.push(window.setTimeout(() => flashThenGo((WARP_TIMING.end - WARP_TIMING.flash) * 1000), WARP_TIMING.flash * 1000));
    }
    return () => {
      stop?.();
      T.forEach((id) => window.clearTimeout(id));
    };
  }, [flashThenGo]);

  return (
    <div className="qh-warp" data-phase={phase} role="dialog" aria-modal="true" aria-label="بوابة السفر إلى المستقبل">
      <canvas ref={canvas} className="qh-warp__canvas" aria-hidden />
      <span className="qh-portal qh-portal--warp" aria-hidden>
        <PortalArt />
      </span>
      <p className="qh-warp__msg" role="status">
        {MESSAGE}
      </p>
      <span className="qh-warp__flash" aria-hidden />
      {phase !== 'flash' && (
        <button type="button" className="qh-warp__skip" onClick={() => flashThenGo(600)}>
          العبور الآن
        </button>
      )}
    </div>
  );
}

/**
 * بوابة الزمن: آلة زمن دائرية — شعار SD GENESIS في المركز، حلقات معدنية وعلامات ساعة،
 * دوّامة ضوئية، وكواكب كثيرة بألوان سحرية تدور حولها (تمر أمام البوابة وخلفها).
 * عند الضغط: مشهد سفر عبر الزمن مع الرسالة، ثم ضوء أبيض ناصع وانتقال فعلي إلى موقع الشركة.
 * variant: full = البوابة الكبيرة داخل مشهد المجرة · mini = النسخة المصغرة في الشريط العلوي.
 */
export default function TimePortal({ variant = 'full' }: { variant?: 'full' | 'mini' }) {
  const [warp, setWarp] = useState(false);
  const mini = variant === 'mini';

  const go = useCallback(() => {
    window.location.assign(SD_GENESIS_URL);
  }, []);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // فتح في تبويب جديد بالمفاتيح المعتادة يبقى كما هو
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    setWarp(true);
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
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  return (
    <>
      <a
        href={SD_GENESIS_URL}
        onClick={onClick}
        className={`qh-portal qh-portal--${variant}`}
        aria-label="بوابة السفر إلى المستقبل — الانتقال إلى موقع شركة SD GENESIS"
      >
        <PortalArt mini={mini} />
      </a>
      {warp && createPortal(<WarpScene onDone={go} />, document.body)}
    </>
  );
}
