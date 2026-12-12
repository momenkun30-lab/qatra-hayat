import { add, clamp, cross, dot, easeInOut, lerp3, mix, norm, qRot, scale, sstep, sub, type Q, type V3 } from './math';
import { surfacePoint, type PathFrame } from './geometry';

/**
 * المخرج السينمائي: قائمة لقطات بعدسات وزوايا مختلفة، بأسلوب تصوير إعلانات السيارات الفاخرة.
 * كل لقطة دالة نقية للزمن القصصي ولحالة الخلية الرئيسية، فتبقى الكاميرا مرتبطة بها دائماً.
 */
export type CellInfo = { p: V3; f: PathFrame; q: Q };
type Shot = { eye: V3; target: V3; up: V3; fov: number; roll: number };
export type CamOut = { eye: V3; target: V3; up: V3; fov: number; flash: number; leak: number; leakX: number; rays: number };

const ORIGIN: V3 = [0, 0, 0];
const u01 = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1);
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInCubic = (x: number) => x * x * x;
const easeInOutQuint = (x: number) => (x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2);
const local = (c: CellInfo, v: V3) => add(qRot(c.q, v), c.p);
const localDir = (c: CellInfo, v: V3) => norm(qRot(c.q, v));
const comb = (p: V3, ...terms: [V3, number][]) => terms.reduce<V3>((acc, [v, k]) => add(acc, scale(v, k)), p);

/* ── اللقطات ─────────────────────────────────────────── */
const SHOTS: ((t: number, c: CellInfo) => Shot)[] = [
  // S1 — لقطة ماكرو بأسلوب FPV تنساب بين الجزيئات الطافية
  (t) => {
    const u = u01(t, 0, 2.0);
    const a = 2.5 - 0.22 * t, r = mix(1.75, 2.35, u);
    return { eye: [Math.sin(a) * r, 0.2 + 0.08 * u, Math.cos(a) * r], target: lerp3([0.55, 0.08, 0.1], ORIGIN, easeInOut(u)), up: [0, 1, 0], fov: 0.95, roll: 0.05 * Math.sin(t * 1.2) };
  },
  // S2 — دوران سريع مائل حول الجزيئات وهي تتجمع (Orbit + Banking)
  (t) => {
    const u = u01(t, 2.0, 3.55);
    const a = 2.06 + 2.3 * easeInOut(u), r = mix(2.6, 3.25, u);
    return { eye: [Math.sin(a) * r, 0.95 + 0.35 * u, Math.cos(a) * r], target: ORIGIN, up: [0, 1, 0], fov: 0.82, roll: -0.09 * Math.sin(Math.PI * u) };
  },
  // S3 — ماكرو شديد القرب ينزلق فوق الطبقة الدهنية الثنائية (Tracking Macro)
  (t, c) => {
    const u = u01(t, 3.55, 4.95);
    const phi = 0.25 + 0.6 * u;
    const { p, n } = surfacePoint(0.8, phi, true);
    const tp: V3 = [-Math.sin(phi), 0, Math.cos(phi)];
    return {
      eye: local(c, comb(p, [n, 0.3], [tp, -0.2])),
      target: local(c, comb(p, [tp, 0.22], [n, -0.04])),
      up: localDir(c, n), fov: 0.92, roll: 0,
    };
  },
  // S4 — لقطة علوية تدور وتقترب من شبكة السبكترين (Rotating Dolly-in)
  (t, c) => {
    const u = u01(t, 4.95, 6.45);
    const th = 0.5 + 1.0 * u;
    return {
      eye: local(c, [0.1, mix(0.78, 0.4, easeInOut(u)), 0.06]),
      target: local(c, [0, 0.04, 0]),
      up: localDir(c, [Math.cos(th), 0, Math.sin(th)]), fov: 0.95, roll: 0,
    };
  },
  // S5 — ابتعاد تدريجي يكشف الهيموغلوبين وهو يملأ الخلية (Pull-out Reveal)
  (t, c) => {
    const u = u01(t, 6.45, 8.25);
    const d = mix(1.0, 3.0, easeInOut(u));
    return { eye: local(c, scale(norm([0.55, 0.4, 0.73]), d)), target: c.p, up: [0, 1, 0], fov: mix(0.92, 0.8, u), roll: 0 };
  },
  // S6 — لقطة البطل: دوران كامل حول الخلية المكتملة يبدأ سريعاً وينتهي ببطء (Hero Orbit)
  (t) => {
    const u = u01(t, 8.25, 10.0);
    const a = 0.5 + 5.2 * (1 - easeOutCubic(u));
    const r = mix(3.0, 2.55, u);
    return { eye: [Math.sin(a) * r, mix(1.15, 0.8, u), Math.cos(a) * r], target: ORIGIN, up: [0, 1, 0], fov: 0.8, roll: -0.1 * (1 - easeOutCubic(u)) };
  },
  // J1 — مطاردة من الخلف: الخلية تنطلق ثم تلحق بها الكاميرا بعدسة عريضة (Chase)
  (t, c) => {
    const u = u01(t, 10.0, 11.25);
    const { t: T, n, b } = c.f;
    return { eye: comb(c.p, [T, -mix(2.5, 2.2, u)], [n, mix(0.75, 0.4, u)], [b, mix(1.25, 0.35, u)]), target: comb(c.p, [T, 0.4]), up: n, fov: mix(0.8, 1.02, sstep(0, 0.6, u)), roll: 0 };
  },
  // J2 — لقطة جانبية بعدسة طويلة تجاري الخلية، والجدار يمر خلفها (Side Tracking)
  (t, c) => {
    const u = u01(t, 11.25, 12.1);
    const { t: T, n, b } = c.f;
    return { eye: comb(c.p, [b, mix(2.15, 1.95, u)], [n, 0.12], [T, -mix(0.35, 0, u)]), target: comb(c.p, [T, 0.15]), up: n, fov: 0.72, roll: 0 };
  },
  // J3 — الكاميرا تلتف أمام الخلية وتصورها من الأمام ثم تكمل للجانب الآخر (Moving Orbit)
  (t, c) => {
    const u = u01(t, 12.1, 13.05);
    const th = Math.PI * easeInOut(u), R = 1.95;
    const { t: T, n, b } = c.f;
    return { eye: comb(c.p, [b, Math.cos(th) * R], [T, Math.sin(th) * R], [n, 0.25 + 0.25 * Math.sin(th)]), target: c.p, up: n, fov: 0.78, roll: 0.1 * Math.sin(th) };
  },
  // J4 — طيران FPV قرب جدار الشريان بين الخلايا، ثم التفاتة للعودة إلى الخلية الرئيسية
  (t, c) => {
    const u = u01(t, 13.05, 13.95);
    const { t: T, n, b } = c.f;
    const wd = norm(add(scale(b, -0.85), scale(n, 0.5)));
    const eye = comb(c.p, [wd, mix(2.0, 2.85, sstep(0, 0.45, u))], [T, mix(0, 3.2, easeInOut(u))]);
    const fwd = norm(add(T, scale(wd, -0.15)));
    const back = norm(sub(c.p, eye));
    const dir = slerpDir(fwd, back, sstep(0.55, 1, u));
    return { eye, target: add(eye, dir), up: n, fov: 1.05, roll: -0.16 * Math.sin(Math.PI * Math.min(1, u * 1.3)) };
  },
  // J5 — لقطة واسعة مرتفعة ثم تقريب ديناميكي سريع نحو الخلية (Dynamic Zoom)
  (t, c) => {
    const u = u01(t, 13.95, 14.85);
    const k = easeInCubic(sstep(0.35, 1, u));
    const { t: T, n, b } = c.f;
    return { eye: comb(c.p, [T, -mix(5.0, 2.3, k)], [n, mix(1.9, 0.45, k)], [b, mix(1.1, 0.25, k)]), target: comb(c.p, [T, mix(1.6, 0, k)]), up: n, fov: mix(0.98, 0.62, k), roll: 0 };
  },
  // J6 — Dolly Zoom (الكاميرا تبتعد والعدسة تضيق: الخلية ثابتة والعالم يتمدد) ثم اندفاع نهائي
  (t, c) => {
    const u1 = u01(t, 14.85, 15.55), u2 = u01(t, 15.55, 16.1);
    const d0 = 2.3, f0 = 0.62;
    let d = mix(d0, 4.2, easeInOut(u1));
    let fov = 2 * Math.atan((Math.tan(f0 / 2) * d0) / d);
    if (u2 > 0) {
      const e = easeInCubic(u2);
      fov = mix(fov, 0.34, e);
      d = mix(d, 1.45, e);
    }
    const { t: T, n, b } = c.f;
    return { eye: comb(c.p, [T, -d], [n, mix(0.45, 0.15, u2)], [b, mix(0.25, 0.05, u2)]), target: c.p, up: n, fov, roll: 0 };
  },
];

type Kind = 'blend' | 'whip' | 'cut' | 'ramp';
/** الانتقالات بين اللقطات (زمن قصصي): مدتها ونوعها واتجاه السوط */
export const TRANSITIONS: { at: number; dur: number; kind: Kind; dir?: 1 | -1 }[] = [
  { at: 2.0, dur: 0.7, kind: 'blend' },
  { at: 3.55, dur: 0.32, kind: 'whip', dir: 1 },
  { at: 4.95, dur: 0, kind: 'cut' },
  { at: 6.45, dur: 0.45, kind: 'ramp', dir: -1 },
  { at: 8.25, dur: 0.5, kind: 'blend' },
  { at: 10.1, dur: 0.8, kind: 'blend' },
  { at: 11.25, dur: 0.34, kind: 'whip', dir: -1 },
  { at: 12.1, dur: 0.2, kind: 'blend' },
  { at: 13.05, dur: 0.25, kind: 'blend' },
  { at: 13.95, dur: 0.36, kind: 'whip', dir: 1 },
  { at: 14.85, dur: 0.15, kind: 'blend' },
];

function slerpDir(a: V3, b: V3, w: number): V3 {
  const d = clamp(dot(a, b), -1, 1);
  if (d > 0.9995) return norm(lerp3(a, b, w));
  if (d < -0.98) {
    let perp = cross(a, [0, 1, 0]);
    if (Math.hypot(...perp) < 1e-3) perp = cross(a, [1, 0, 0]);
    perp = norm(perp);
    return norm(add(scale(a, Math.cos(Math.PI * w)), scale(perp, Math.sin(Math.PI * w))));
  }
  const th = Math.acos(d), s = Math.sin(th);
  return norm(add(scale(a, Math.sin((1 - w) * th) / s), scale(b, Math.sin(w * th) / s)));
}

function rotateAbout(v: V3, axis: V3, ang: number): V3 {
  const c = Math.cos(ang), s = Math.sin(ang);
  return add(add(scale(v, c), scale(cross(axis, v), s)), scale(axis, dot(axis, v) * (1 - c)));
}

/** حالة الكاميرا في لحظة قصصية معيّنة */
export function cameraAt(t: number, c: CellInfo): CamOut {
  let i = TRANSITIONS.findIndex((tr) => t < tr.at - tr.dur / 2);
  if (i === -1) i = TRANSITIONS.length;
  let shot = SHOTS[i](t, c);
  let flash = 0, leak = 0, leakX = 0.5, roll = shot.roll;

  // هل نحن داخل نافذة انتقال؟
  for (let k = 0; k < TRANSITIONS.length; k++) {
    const tr = TRANSITIONS[k];
    if (tr.kind === 'cut') {
      if (t >= tr.at && t < tr.at + 0.35) flash = 0.32 * Math.exp(-(t - tr.at) / 0.1);
      continue;
    }
    const a = tr.at - tr.dur / 2;
    if (t < a || t > tr.at + tr.dur / 2) continue;
    const raw = (t - a) / tr.dur;
    const w = tr.kind === 'blend' ? easeInOut(raw) : easeInOutQuint(raw);
    const A = SHOTS[k](t, c), B = SHOTS[k + 1](t, c);
    const dA = norm(sub(A.target, A.eye)), dB = norm(sub(B.target, B.eye));
    const eye = lerp3(A.eye, B.eye, w);
    const dir = slerpDir(dA, dB, w);
    shot = { eye, target: add(eye, dir), up: norm(lerp3(A.up, B.up, w)), fov: mix(A.fov, B.fov, w), roll: mix(A.roll, B.roll, w) };
    roll = shot.roll;
    if (tr.kind === 'whip' || tr.kind === 'ramp') {
      const bell = Math.sin(Math.PI * raw);
      roll += (tr.dir ?? 1) * 0.13 * bell;
      leak = 0.85 * bell;
      leakX = (tr.dir ?? 1) > 0 ? 1.25 - 1.5 * raw : -0.25 + 1.5 * raw;
    }
    break;
  }

  const dir = norm(sub(shot.target, shot.eye));
  let up = shot.up;
  if (Math.abs(dot(up, dir)) > 0.98) up = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  if (roll) up = rotateAbout(up, dir, roll);
  const rays = sstep(10.3, 11.2, t) * (1 - sstep(15.6, 16.0, t));
  return { eye: shot.eye, target: shot.target, up, fov: shot.fov, flash, leak, leakX, rays };
}
