'use client';

import { useEffect, useRef, useState } from 'react';
import { cinematicSupport } from './cinematic/support';

/**
 * خلفية مجرى الدم في القسم الرئيسي.
 * - صورة ثابتة خفيفة (CSS) تظهر فوراً، وتبقى وحدها عند تقليل الحركة أو على الأجهزة الضعيفة.
 * - المشهد ثلاثي الأبعاد يُحمَّل لاحقاً فقط (بعد انتهاء الافتتاحية السينمائية ووقت فراغ المتصفح)
 *   حتى لا يبطئ فتح الصفحة، ويتوقف تلقائياً عند الخروج من القسم أو إخفاء التبويب.
 */
export default function HeroBloodstream() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const support = cinematicSupport();
    if (!support.ok) return;

    let alive = true;
    let scene: import('./bloodstream/engine').Bloodstream | null = null;
    let visible = false;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;
    let idle = 0;

    const sync = () => {
      if (!scene) return;
      if (visible && !document.hidden) scene.start();
      else scene.stop();
    };
    const onVisibility = () => sync();

    const boot = () => {
      if (!alive || scene) return;
      import('./bloodstream/engine')
        .then(({ createBloodstream }) => {
          if (!alive) return;
          try {
            scene = createBloodstream(canvas, support.quality, () => alive && setLive(false));
          } catch {
            return; // يبقى البديل الثابت
          }
          setLive(true);
          io = new IntersectionObserver((entries) => {
            visible = entries.some((e) => e.isIntersecting);
            sync();
          });
          io.observe(wrap);
          ro = new ResizeObserver(() => scene?.resize());
          ro.observe(wrap);
          document.addEventListener('visibilitychange', onVisibility);
        })
        .catch(() => undefined);
    };

    // لا نشغّل مشهدين ثلاثيي الأبعاد معاً: ننتظر انتهاء الافتتاحية السينمائية إن كانت تعمل
    const schedule = () => {
      if (document.documentElement.hasAttribute('data-intro-active')) return;
      window.removeEventListener('qh:intro', schedule);
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
        .requestIdleCallback;
      idle = ric ? ric(boot, { timeout: 1500 }) : window.setTimeout(boot, 400);
    };
    window.addEventListener('qh:intro', schedule);
    schedule();

    return () => {
      alive = false;
      window.removeEventListener('qh:intro', schedule);
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (cic) cic(idle);
      window.clearTimeout(idle);
      document.removeEventListener('visibilitychange', onVisibility);
      io?.disconnect();
      ro?.disconnect();
      scene?.destroy();
    };
  }, []);

  return (
    <div ref={wrapRef} aria-hidden className="qh-stream" data-live={live}>
      {/* البديل الثابت: كريات مرسومة بالتدرجات، بعمق وضبابية مختلفة */}
      <div className="qh-stream__poster">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className={`qh-stream__cell qh-stream__cell--${i + 1}`} />
        ))}
      </div>
      <canvas ref={canvasRef} className="qh-stream__canvas" />
      <span className="qh-stream__shade" />
    </div>
  );
}
