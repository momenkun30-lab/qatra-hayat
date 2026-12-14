'use client';

import { useLayoutEffect } from 'react';

export type StageInsets = { top: number; bottom: number };

/**
 * يقيس الشريطين الثابتين (الشريط العلوي وشريط FROM SD GENESIS السفلي)
 * حتى تُعرض الافتتاحية في المساحة بينهما فيبقيان ظاهرين أثناء تشغيلها.
 */
export function measureStage(): StageInsets {
  const header = document.querySelector<HTMLElement>('header.qh-topbar');
  const strip = document.querySelector<HTMLElement>('.sdg-strip');
  const top = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 0;
  const bottom = strip ? Math.max(0, Math.round(window.innerHeight - strip.getBoundingClientRect().top)) : 0;
  return { top, bottom };
}

/** يضبط ‎--qh-stage-top و ‎--qh-stage-bottom ويحدّثهما عند تغيّر حجم الشاشة أو الشريطين */
export function useIntroStage(active: boolean) {
  useLayoutEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    let raf = 0;
    const apply = () => {
      const { top, bottom } = measureStage();
      root.style.setProperty('--qh-stage-top', `${top}px`);
      root.style.setProperty('--qh-stage-bottom', `${bottom}px`);
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(apply);
    };
    apply();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    document.querySelectorAll('header.qh-topbar, .sdg-strip').forEach((el) => ro?.observe(el));
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [active]);
}
