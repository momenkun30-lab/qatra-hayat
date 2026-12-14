'use client';

import { useEffect, useRef } from 'react';
import TimePortal from '../TimePortal';
import { drawGalaxy, drawStars } from './space';

/**
 * مشهد بوابة السفر إلى المستقبل: مجرة حلزونية تدور ببطء، نجوم تتلألأ وتنجرف، سُدُم ملونة،
 * وحلقات زمن تدور خلف البوابة. المجرة والنجوم تُرسم مرة واحدة ثم تتحرك بـ transform فقط،
 * وتتوقف الحركة كلها عند الخروج من الشاشة.
 */
export default function PortalGalaxy() {
  const root = useRef<HTMLElement>(null);
  const galaxy = useRef<HTMLCanvasElement>(null);
  const starsA = useRef<HTMLCanvasElement>(null);
  const starsB = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const paint = () => {
      if (galaxy.current) drawGalaxy(galaxy.current);
      if (starsA.current) drawStars(starsA.current, 11, 1);
      if (starsB.current) drawStars(starsB.current, 29, 0.7);
    };
    paint();
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - w) > 40) {
        w = el.clientWidth;
        paint();
      }
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      el.dataset.paused = e.isIntersecting ? '' : 'on';
    });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <section ref={root} className="qh-galaxy" aria-labelledby="qh-galaxy-title">
      <div className="qh-galaxy__sky" aria-hidden>
        <span className="qh-galaxy__nebula qh-galaxy__nebula--a" />
        <span className="qh-galaxy__nebula qh-galaxy__nebula--b" />
        <canvas ref={galaxy} className="qh-galaxy__spiral" />
        <canvas ref={starsA} className="qh-galaxy__stars qh-galaxy__stars--a" />
        <canvas ref={starsB} className="qh-galaxy__stars qh-galaxy__stars--b" />
        <span className="qh-galaxy__comet qh-galaxy__comet--1" />
        <span className="qh-galaxy__comet qh-galaxy__comet--2" />
      </div>
      <div className="qh-galaxy__portal">
        <span aria-hidden className="qh-galaxy__time qh-galaxy__time--1" />
        <span aria-hidden className="qh-galaxy__time qh-galaxy__time--2" />
        <span aria-hidden className="qh-galaxy__time qh-galaxy__time--3" />
        <TimePortal variant="full" />
      </div>
      <div className="qh-galaxy__text">
        <h2 id="qh-galaxy-title" className="qh-galaxy__title">بوابة السفر إلى المستقبل</h2>
        <p className="qh-galaxy__hint">اضغط على البوابة للانتقال إلى مكان صناعة المستقبل</p>
      </div>
    </section>
  );
}
