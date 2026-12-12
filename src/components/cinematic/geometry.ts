import { add, cross, len, lerp3, norm, rng, scale, sub, type V3 } from './math';

/**
 * شكل خلية الدم الحمراء (قرص مقعّر الوجهين) وفق نموذج Evans–Fung:
 * نصف السماكة h(ρ) = ½·√(1−ρ²)·(C0 + C2ρ² + C4ρ⁴)
 * بمعاملات مُطبّعة على نصف القطر R0 = 3.91 ميكرومتر:
 * C0 = 0.81/3.91، C2 = 7.83/3.91، C4 = −4.39/3.91.
 * سماكة المركز ≈ 0.8 ميكرومتر والحافة ≈ 2.4 ميكرومتر. الخلية الناضجة بلا نواة.
 */
const C0 = 0.81 / 3.91;
const C2 = 7.83 / 3.91;
const C4 = -4.39 / 3.91;

export function halfThickness(rho: number): number {
  const r2 = rho * rho;
  return 0.5 * Math.sqrt(Math.max(0, 1 - r2)) * (C0 + C2 * r2 + C4 * r2 * r2);
}

function dh(rho: number): number {
  const e = 1e-4;
  return (halfThickness(Math.min(rho + e, 0.99999)) - halfThickness(Math.max(rho - e, 0))) / (2 * e);
}

/** نقطة على سطح الخلية (القرص في المستوى XZ والسماكة على Y) مع العمود الخارجي */
export function surfacePoint(rho: number, phi: number, top: boolean): { p: V3; n: V3 } {
  const h = halfThickness(rho);
  const s = top ? 1 : -1;
  const c = Math.cos(phi), si = Math.sin(phi);
  const p: V3 = [rho * c, s * h, rho * si];
  const g = dh(rho);
  const n = norm([-g * c, s, -g * si]);
  return { p, n };
}

export type Mesh = { pos: Float32Array; nor: Float32Array; idx: Uint32Array | Uint16Array };

export function buildCellMesh(nS: number, nPhi: number): Mesh {
  const verts: number[] = [];
  const nors: number[] = [];
  for (let i = 0; i <= nS; i++) {
    const s = (Math.PI * i) / nS;
    const rho = Math.min(Math.sin(s), 1);
    const top = s <= Math.PI / 2;
    for (let j = 0; j <= nPhi; j++) {
      const phi = (2 * Math.PI * j) / nPhi;
      if (Math.abs(s - Math.PI / 2) < 1e-6) {
        // الحافة: العمود أفقي
        verts.push(Math.cos(phi), 0, Math.sin(phi));
        nors.push(Math.cos(phi), 0, Math.sin(phi));
      } else if (i === 0 || i === nS) {
        const { p } = surfacePoint(0, phi, top);
        verts.push(...p);
        nors.push(0, top ? 1 : -1, 0);
      } else {
        const { p, n } = surfacePoint(rho, phi, top);
        verts.push(...p);
        nors.push(...n);
      }
    }
  }
  const idx: number[] = [];
  const row = nPhi + 1;
  for (let i = 0; i < nS; i++) {
    for (let j = 0; j < nPhi; j++) {
      const a = i * row + j, b = a + row, c = a + 1, d = b + 1;
      idx.push(a, c, b, c, d, b);
    }
  }
  const count = verts.length / 3;
  return {
    pos: new Float32Array(verts),
    nor: new Float32Array(nors),
    idx: count > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
  };
}

/** نقاط موزعة بانتظام تقريبي على السطح (تُستخدم لجزيئات الغشاء وشبكة السبكترين) */
export function sampleSurface(count: number, seed: number) {
  const r = rng(seed);
  const pts: { p: V3; n: V3 }[] = [];
  for (let i = 0; i < count; i++) {
    const rho = Math.min(Math.sqrt(r()), 0.992);
    const phi = r() * Math.PI * 2;
    pts.push(surfacePoint(rho, phi, r() < 0.5));
  }
  return pts;
}

/** نقاط داخل حجم الخلية (للهيموغلوبين) */
export function sampleInterior(count: number, seed: number): V3[] {
  const r = rng(seed);
  const out: V3[] = [];
  while (out.length < count) {
    const rho = Math.sqrt(r()) * 0.93;
    const phi = r() * Math.PI * 2;
    const h = halfThickness(rho) * 0.78;
    out.push([rho * Math.cos(phi), (r() * 2 - 1) * h, rho * Math.sin(phi)]);
  }
  return out;
}

/* ── مسار الشريان: منحنى Catmull–Rom مع إطارات منقولة على التوازي ── */
export type PathFrame = { p: V3; t: V3; n: V3; b: V3 };

export class VesselPath {
  readonly samples: PathFrame[] = [];
  readonly arc: number[] = [];
  readonly length: number;

  constructor(points: V3[], resolution = 900) {
    const pts = [points[0], ...points, points[points.length - 1]];
    const raw: V3[] = [];
    const segs = points.length - 1;
    for (let k = 0; k <= resolution; k++) {
      const u = (k / resolution) * segs;
      const i = Math.min(Math.floor(u), segs - 1);
      const t = u - i;
      raw.push(catmull(pts[i], pts[i + 1], pts[i + 2], pts[i + 3], t));
    }
    let acc = 0;
    let n: V3 = [0, 1, 0];
    for (let k = 0; k < raw.length; k++) {
      if (k > 0) acc += len(sub(raw[k], raw[k - 1]));
      this.arc.push(acc);
      const a = raw[Math.max(0, k - 1)], b = raw[Math.min(raw.length - 1, k + 1)];
      const t = norm(sub(b, a));
      // نقل متوازٍ: نزيل مركبة المماس من العمود السابق
      n = norm(sub(n, scale(t, n[0] * t[0] + n[1] * t[1] + n[2] * t[2])));
      const bN = norm(cross(t, n));
      this.samples.push({ p: raw[k], t, n, b: bN });
    }
    this.length = acc;
  }

  /** الإطار عند مسافة s على طول المسار */
  at(s: number): PathFrame {
    const L = this.length;
    const x = Math.min(Math.max(s, 0), L);
    let lo = 0, hi = this.arc.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.arc[mid] < x) lo = mid; else hi = mid;
    }
    const span = this.arc[hi] - this.arc[lo] || 1;
    const f = (x - this.arc[lo]) / span;
    const A = this.samples[lo], B = this.samples[hi];
    return { p: lerp3(A.p, B.p, f), t: norm(lerp3(A.t, B.t, f)), n: norm(lerp3(A.n, B.n, f)), b: norm(lerp3(A.b, B.b, f)) };
  }

  /** أول مسافة على المسار يمر عندها بنقطة الأصل تقريباً */
  arcAtZ(z: number): number {
    let best = 0, bd = Infinity;
    this.samples.forEach((f, i) => {
      const d = Math.abs(f.p[2] - z) + Math.abs(f.p[0]) + Math.abs(f.p[1]);
      if (d < bd) { bd = d; best = this.arc[i]; }
    });
    return best;
  }
}

function catmull(p0: V3, p1: V3, p2: V3, p3: V3, t: number): V3 {
  const t2 = t * t, t3 = t2 * t;
  const f = (a: number, b: number, c: number, d: number) =>
    0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])];
}

/** أنبوب جدار الشريان مع تموجات عضوية، والعمود متجه للداخل */
export function buildVessel(path: VesselPath, rings: number, around: number, radius: number): Mesh & { uv: Float32Array } {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (let i = 0; i <= rings; i++) {
    const s = (i / rings) * path.length;
    const f = path.at(s);
    for (let j = 0; j <= around; j++) {
      const th = (j / around) * Math.PI * 2;
      const dir = add(scale(f.n, Math.cos(th)), scale(f.b, Math.sin(th)));
      const bump = 1 + 0.07 * Math.sin(3 * th + s * 0.9) + 0.045 * Math.sin(7 * th - s * 1.7) + 0.03 * Math.sin(s * 3.1);
      const p = add(f.p, scale(dir, radius * bump));
      pos.push(...p);
      nor.push(-dir[0], -dir[1], -dir[2]);
      uv.push(s, j / around);
    }
  }
  const idx: number[] = [];
  const row = around + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * row + j, b = a + row, c = a + 1, d = b + 1;
      idx.push(a, b, c, c, b, d);
    }
  }
  const count = pos.length / 3;
  return {
    pos: new Float32Array(pos),
    nor: new Float32Array(nor),
    uv: new Float32Array(uv),
    idx: count > 65535 ? new Uint32Array(idx) : new Uint16Array(idx),
  };
}
