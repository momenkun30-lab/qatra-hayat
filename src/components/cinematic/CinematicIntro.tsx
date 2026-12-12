'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronsLeft, Volume2, VolumeX } from 'lucide-react';
import SdGenesisCredit from '../SdGenesisCredit';
import { createEngine, type Engine } from './engine';
import { startScore, type Score } from './audio';
import { CAPTIONS, CREDIT, storyAt, WALL_END } from './timeline';
import { CINEMA_SEEN_KEY, INTRO_SESSION_KEY, type Quality } from './support';

const DROP = 'M32 3C32 3 7 33 7 51.5C7 65.6 18.2 77 32 77C45.8 77 57 65.6 57 51.5C57 33 32 3 32 3Z';
const REVEAL_MS = 1050;

type Props = { quality: Quality; onDone: () => void; onFail: () => void };

/**
 * الافتتاحية السينمائية: تكوين خلية دم حمراء من مكوناتها ثم رحلتها داخل الشريان،
 * ثم تنكمش الخلية إلى قطرة الشعار في أعلى الموقع.
 */
export default function CinematicIntro({ quality, onDone, onFail }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const scoreRef = useRef<Score | null>(null);
  const timeRef = useRef(0);
  const finishingRef = useRef(false);
  const [caption, setCaption] = useState(-1);
  const [credit, setCredit] = useState(false);
  const [sound, setSound] = useState(false);
  const [reveal, setReveal] = useState<null | { from: DOMRect | null }>(null);
  const [ready, setReady] = useState(false);

  const finish = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    try {
      window.localStorage.setItem(CINEMA_SEEN_KEY, '1');
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      /* التخزين غير متاح */
    }
    scoreRef.current?.transition();
    scoreRef.current?.stopSoon();
    setCaption(-1);
    setCredit(false);
    const target = document.querySelector('[data-brand-drop]')?.getBoundingClientRect() ?? null;
    setReveal({ from: target });
  }, []);

  /* المحرك والحلقة الزمنية */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let engine: Engine;
    try {
      engine = createEngine(canvas, quality);
    } catch {
      onFail();
      return;
    }
    engineRef.current = engine;
    const maxDpr = quality === 'high' ? 1.75 : 1;
    let dprScale = 1;
    const size = () => engine.resize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, maxDpr) * dprScale);
    size();
    window.addEventListener('resize', size);
    const onLost = (e: Event) => {
      e.preventDefault();
      finish();
    };
    canvas.addEventListener('webglcontextlost', onLost);
    document.documentElement.style.overflow = 'hidden';

    let raf = 0;
    let start = performance.now();
    let pausedAt: number | null = null;
    let frames = 0, slowSum = 0, lastNow = start;
    let capIdx = -1, creditOn = false, shown = false;

    const loop = (now: number) => {
      const wall = (now - start) / 1000;
      timeRef.current = wall;
      engine.render(Math.min(wall, WALL_END));
      // العبارات مرتبطة بزمن القصة (مع الإبطاء والتسريع السينمائي)
      const t = storyAt(wall);
      if (!shown) { shown = true; setReady(true); }

      // ضبط تلقائي للدقة على الأجهزة الضعيفة
      frames++;
      slowSum += now - lastNow;
      lastNow = now;
      if (frames === 40) {
        const avg = slowSum / 40;
        if (avg > 42 && dprScale > 0.5) {
          dprScale *= 0.72;
          size();
        }
        frames = 0;
        slowSum = 0;
      }

      const ci = CAPTIONS.findIndex((c) => t >= c.from && t < c.to);
      if (ci !== capIdx) { capIdx = ci; setCaption(ci); }
      const cr = t >= CREDIT.from && t < CREDIT.to;
      if (cr !== creditOn) { creditOn = cr; setCredit(cr); }

      if (wall >= WALL_END) {
        finish();
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onVis = () => {
      if (document.hidden) {
        pausedAt = performance.now();
        cancelAnimationFrame(raf);
      } else if (pausedAt !== null && !finishingRef.current) {
        start += performance.now() - pausedAt;
        pausedAt = null;
        lastNow = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && finish();
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', size);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      document.documentElement.style.overflow = '';
      scoreRef.current?.mute();
      engine.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality]);

  /* انتقال سينمائي: الشاشة الحمراء تنكمش إلى قطرة الشعار في الترويسة */
  const dropRef = useRef<SVGPathElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reveal) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const diag = Math.hypot(vw, vh);
    // مركز جسم القطرة في إحداثيات الشكل (64×80) هو (32, 51.5) ونصف قطره ≈ 25
    const k0 = (diag / 2 / 22) * 1.15;
    const from = { x: vw / 2, y: vh / 2, k: k0 };
    const r = reveal.from;
    const to = r && r.width > 0
      ? { x: r.left + (32 / 64) * r.width, y: r.top + (51.5 / 80) * r.height, k: r.width / 64 }
      : { x: vw / 2, y: vh / 2, k: 0.0001 };
    const main = document.getElementById('main');
    main?.animate(
      [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
      { duration: 800, delay: 260, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' },
    );
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / REVEAL_MS);
      const e = ease(p);
      // تصغير لوغاريتمي يبدو أنعم للعين من الخطي
      const k = Math.exp(Math.log(from.k) + (Math.log(to.k) - Math.log(from.k)) * e);
      const x = from.x + (to.x - from.x) * e;
      const y = from.y + (to.y - from.y) * e;
      dropRef.current?.setAttribute('transform', `translate(${x - 32 * k} ${y - 51.5 * k}) scale(${k})`);
      if (overlayRef.current) {
        overlayRef.current.style.backgroundColor = 'transparent';
        overlayRef.current.style.opacity = p > 0.86 ? String(1 - (p - 0.86) / 0.14) : '1';
      }
      if (p < 1) raf = requestAnimationFrame(step);
      else {
        document.documentElement.style.overflow = '';
        onDone();
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [reveal, onDone]);

  const toggleSound = () => {
    if (sound) {
      scoreRef.current?.mute();
      scoreRef.current = null;
      setSound(false);
    } else {
      scoreRef.current = startScore(timeRef.current);
      setSound(Boolean(scoreRef.current));
    }
  };

  const cap = caption >= 0 ? CAPTIONS[caption] : null;

  if (reveal) {
    return (
      <div ref={overlayRef} className="pointer-events-none fixed inset-0 z-[100]" style={{ backgroundColor: '#C81E3A' }} aria-hidden>
        <svg width="100%" height="100%" className="absolute inset-0">
          <path ref={dropRef} d={DROP} fill="#C81E3A" transform={`translate(${-1e4} 0) scale(1)`} />
        </svg>
      </div>
    );
  }

  return (
    <div role="dialog" aria-label="افتتاحية قطرة حياة" className="fixed inset-0 z-[100] bg-[#050102]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
          <span className="h-3 w-3 animate-ping rounded-full bg-brand/70" />
        </div>
      )}

      {/* أزرار التحكم */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 sm:p-6" style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={sound}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-black/30 px-4 text-[14px] font-semibold text-white/90 backdrop-blur-md transition-colors hover:bg-black/45"
        >
          {sound ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}
          {sound ? 'كتم الصوت' : 'تشغيل الصوت'}
        </button>
        <button
          type="button"
          onClick={finish}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-4 text-[14px] font-semibold text-white/90 backdrop-blur-md transition-colors hover:bg-black/45"
        >
          تخطي المقدمة
          <ChevronsLeft size={18} aria-hidden />
        </button>
      </div>

      {/* شرح علمي لكل مرحلة */}
      <div className="pointer-events-none absolute bottom-0 start-0 p-5 sm:p-8" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }} aria-live="polite">
        {cap && (
          <div key={caption} className="animate-fade-up">
            <span className="mb-2 block h-px w-10 bg-white/50" />
            <p className="text-[16px] font-semibold leading-7 text-white/95 sm:text-[18px]">{cap.ar}</p>
            <p className="ltr text-start text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">{cap.en}</p>
          </div>
        )}
      </div>

      {/* FROM SD GENESIS */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-[22%] flex justify-center transition-all duration-700 ${credit ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
      >
        <SdGenesisCredit variant="intro" />
      </div>
    </div>
  );
}
