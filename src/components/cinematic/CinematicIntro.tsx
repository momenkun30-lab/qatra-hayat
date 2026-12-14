'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import SkipFrame from '../SkipFrame';
import { measureStage } from '../introStage';
import { createEngine, type Engine } from './engine';
import { startScore, type Score } from './audio';
import { CAPTIONS, storyAt, WALL_END } from './timeline';
import type { Quality } from './support';

const DROP = 'M32 3C32 3 7 33 7 51.5C7 65.6 18.2 77 32 77C45.8 77 57 65.6 57 51.5C57 33 32 3 32 3Z';
const REVEAL_MS = 1050;

type Props = { quality: Quality; onDone: () => void; onFail: () => void };

/**
 * الافتتاحية السينمائية: تكوين خلية دم حمراء من مكوناتها ثم رحلتها داخل الشريان،
 * ثم تنكمش الخلية إلى قطرة الشعار في أعلى الموقع.
 * تُعرض بين الشريط العلوي والسفلي (‎.qh-stage) فيبقيان ظاهرين، مع «صدقة جارية» في الأعلى
 * وزر التخطي في إطار في منتصف الأسفل.
 */
export default function CinematicIntro({ quality, onDone, onFail }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const scoreRef = useRef<Score | null>(null);
  const timeRef = useRef(0);
  const finishingRef = useRef(false);
  const [caption, setCaption] = useState(-1);
  // الصوت مشغّل افتراضياً عند كل دخول، والمستخدم هو من يكتمه
  const [sound, setSound] = useState(true);
  const wantSound = useRef(true);
  const [reveal, setReveal] = useState<null | { from: DOMRect | null }>(null);
  const [ready, setReady] = useState(false);

  const finish = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    scoreRef.current?.transition();
    scoreRef.current?.stopSoon();
    setCaption(-1);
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
    // المشهد بحجم المساحة بين الشريطين (لا الشاشة كاملة)
    let lastKey = '';
    const size = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr) * dprScale;
      const key = `${w}x${h}@${dpr}`;
      if (key === lastKey) return; // لا نعيد إنشاء ذاكرة الرسوميات إن لم يتغير الحجم
      lastKey = key;
      engine.resize(w, h, dpr);
    };
    size();
    window.addEventListener('resize', size);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => size()) : null;
    ro?.observe(canvas);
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
    let capIdx = -1, shown = false;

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
      ro?.disconnect();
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
  const svgRef = useRef<SVGSVGElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!reveal) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    // يبدأ الانتقال داخل المساحة بين الشريطين فقط، ثم تطير القطرة الصغيرة إلى شعار الشريط العلوي
    const stage = measureStage();
    const sh = Math.max(1, vh - stage.top - stage.bottom);
    const diag = Math.hypot(vw, sh);
    // مركز جسم القطرة في إحداثيات الشكل (64×80) هو (32, 51.5) ونصف قطره ≈ 25
    const k0 = (diag / 2 / 22) * 1.15;
    const from = { x: vw / 2, y: stage.top + sh / 2, k: k0 };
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
      // القطرة لا تغطي الشريطين وهي كبيرة؛ يُفتح القص العلوي فقط حين تصغر وتقترب من الشعار
      const open = p < 0.7 ? 0 : Math.min(1, (p - 0.7) / 0.15);
      if (svgRef.current) svgRef.current.style.clipPath = `inset(${stage.top * (1 - open)}px 0 ${stage.bottom}px 0)`;
      if (fillRef.current) fillRef.current.style.opacity = '0';
      if (overlayRef.current) overlayRef.current.style.opacity = p > 0.86 ? String(1 - (p - 0.86) / 0.14) : '1';
      if (p < 1) raf = requestAnimationFrame(step);
      else {
        document.documentElement.style.overflow = '';
        onDone();
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [reveal, onDone]);

  /* الصوت يبدأ تلقائياً. إن منعه المتصفح (سياسة التشغيل التلقائي) نُعيد تشغيله
     متزامناً مع الصورة عند أول لمسة أو ضغطة في أي مكان، ما لم يكتمه المستخدم. */
  useEffect(() => {
    const EVENTS = ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'] as const;
    const start = () => {
      if (!wantSound.current || finishingRef.current || scoreRef.current) return;
      const s = startScore(timeRef.current);
      if (!s) {
        wantSound.current = false;
        setSound(false);
        return;
      }
      scoreRef.current = s;
    };
    const disarm = () => EVENTS.forEach((ev) => window.removeEventListener(ev, onGesture, true));
    function onGesture(e: Event) {
      // زر الكتم يقرر بنفسه؛ لا نشغّل الصوت لحظة الضغط على الكتم
      if ((e.target as Element | null)?.closest?.('[data-sound-toggle]')) return;
      disarm();
      start();
    }
    start();
    const check = window.setTimeout(() => {
      const s = scoreRef.current;
      if (s && !s.running()) {
        // المتصفح أوقفه: نتخلص من هذا المسار (زمنه متجمد) ونبدأ من جديد مع أول لمسة
        s.mute();
        scoreRef.current = null;
        EVENTS.forEach((ev) => window.addEventListener(ev, onGesture, { capture: true, passive: true }));
      }
    }, 300);
    return () => {
      window.clearTimeout(check);
      disarm();
    };
  }, []);

  const toggleSound = () => {
    if (sound) {
      wantSound.current = false;
      scoreRef.current?.mute();
      scoreRef.current = null;
      setSound(false);
    } else {
      wantSound.current = true;
      scoreRef.current = startScore(timeRef.current);
      setSound(Boolean(scoreRef.current));
    }
  };

  const cap = caption >= 0 ? CAPTIONS[caption] : null;

  if (reveal) {
    return (
      <div ref={overlayRef} className="pointer-events-none fixed inset-0 z-[100]" aria-hidden>
        <div ref={fillRef} className="qh-stage" style={{ backgroundColor: '#C81E3A', zIndex: 0 }} />
        <svg ref={svgRef} width="100%" height="100%" className="absolute inset-0" style={{ clipPath: 'inset(var(--qh-stage-top, 72px) 0 var(--qh-stage-bottom, 0px) 0)' }}>
          <path ref={dropRef} d={DROP} fill="#C81E3A" transform={`translate(${-1e4} 0) scale(1)`} />
        </svg>
      </div>
    );
  }

  return (
    <div role="dialog" aria-label="افتتاحية قطرة حياة" className="qh-stage bg-[#050102]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
          <span className="h-3 w-3 animate-ping rounded-full bg-brand/70" />
        </div>
      )}

      {/* صدقة جارية: ذهبي ← فضي ← أخضر يتغير بالتدريج */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center px-4 pt-5 sm:pt-7">
        <h2 className="qh-intro-title qh-intro-title--dark sdg-wave sdg-wave--bright">صدقة جارية</h2>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-4 sm:p-6">
        {/* شرح علمي لكل مرحلة */}
        <div className="pointer-events-none min-h-[60px] self-start" aria-live="polite">
          {cap && (
            <div key={caption} className="animate-fade-up">
              <span className="mb-2 block h-px w-10 bg-white/50" />
              <p className="text-[16px] font-semibold leading-7 text-white/95 sm:text-[18px]">{cap.ar}</p>
              <p className="ltr text-start text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">{cap.en}</p>
            </div>
          )}
        </div>

        {/* FROM SD GENESIS فوق زر التخطي: نص كبير بلا إطار ولا شعار، يتدرج ذهبي ← فضي ← أخضر */}
        <div className="pointer-events-none flex justify-center">
          <p dir="ltr" className="qh-intro-from qh-intro-title--dark sdg-wave sdg-wave--bright">FROM SD GENESIS</p>
        </div>

        {/* زر التخطي داخل الإطار، في المنتصف */}
        <div className="-mt-1 flex justify-center">
          <SkipFrame onSkip={finish} sound={{ on: sound, toggle: toggleSound }} />
        </div>
      </div>
    </div>
  );
}
