export type Quality = 'high' | 'low';

/** فحص خفيف (خارج حزمة المحرك): هل يستطيع هذا الجهاز تشغيل الافتتاحية ثلاثية الأبعاد؟ */
export function cinematicSupport(): { ok: boolean; quality: Quality } {
  if (typeof window === 'undefined') return { ok: false, quality: 'low' };
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return { ok: false, quality: 'low' };
  if (nav.connection?.saveData) return { ok: false, quality: 'low' };
  if (/(^|-)2g$/.test(nav.connection?.effectiveType ?? '')) return { ok: false, quality: 'low' };
  if ((nav.deviceMemory ?? 4) < 1.5) return { ok: false, quality: 'low' };
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return { ok: false, quality: 'low' };
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return { ok: false, quality: 'low' };
  }
  const weak =
    (nav.hardwareConcurrency ?? 4) <= 4 ||
    (nav.deviceMemory ?? 4) <= 3 ||
    nav.connection?.effectiveType === '3g' ||
    /Android [4-8]\b/.test(navigator.userAgent);
  return { ok: true, quality: weak ? 'low' : 'high' };
}

export const CINEMA_SEEN_KEY = 'qh_cinema_seen_v1';
export const INTRO_SESSION_KEY = 'qh_intro_session';
