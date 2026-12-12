import {
  add, invert, lerp3, lookAt, mix, mul, norm, perspective, qAxis, qMul, rng, scale, sstep, sub, trs, type Q, type V3,
} from './math';
import { cameraAt, type CamOut, type CellInfo } from './camera';
import { buildCellMesh, buildVessel, halfThickness, sampleInterior, sampleSurface, VesselPath } from './geometry';
import * as S from './shaders';
import { storyAt, T } from './timeline';

export type Quality = 'high' | 'low';

const QUALITY = {
  high: { cellS: 56, cellPhi: 112, molecules: 1500, nodes: 260, hb: 520, flock: 78, plasma: 900, rings: 420, around: 56 },
  low: { cellS: 36, cellPhi: 72, molecules: 700, nodes: 150, hb: 220, flock: 40, plasma: 350, rings: 240, around: 34 },
} as const;

const TUBE_RADIUS = 3.6;
const NEAR = 0.04, FAR = 95;

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export type Engine = {
  render: (t: number) => void;
  resize: (w: number, h: number, dpr: number) => void;
  dispose: () => void;
};

export function createEngine(canvas: HTMLCanvasElement, quality: Quality, opts: { preserve?: boolean } = {}): Engine {
  const ctx = canvas.getContext('webgl2', {
    antialias: false, alpha: false, depth: true, stencil: false,
    powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.preserve,
  });
  if (!ctx) throw new Error('webgl2-unavailable');
  const gl: WebGL2RenderingContext = ctx;
  const Q = QUALITY[quality];

  /* ── أدوات GL ─────────────────────────────────────── */
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const program = (vs: string, fs: string, uniforms: string[]): Prog => {
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    const u: Prog['u'] = {};
    for (const n of uniforms) u[n] = gl.getUniformLocation(p, n);
    return { p, u };
  };
  const buffer = (data: ArrayBufferView, target: number = gl.ARRAY_BUFFER, usage: number = gl.STATIC_DRAW) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, usage);
    return b;
  };
  const attrib = (loc: number, buf: WebGLBuffer, size: number, stride = 0, offset = 0, divisor = 0) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
    gl.vertexAttribDivisor(loc, divisor);
  };

  /* ── البرامج ─────────────────────────────────────── */
  const pBg = program(S.FULLSCREEN_VS, S.BG_FS, ['uTime', 'uAspect', 'uBeam', 'uFogCol']);
  const pCell = program(S.CELL_VS, S.CELL_FS, ['uVP', 'uCam', 'uL', 'uFogCol', 'uFogDen', 'uOpacity', 'uFill', 'uGlow', 'uFwd', 'uEnv']);
  const pVessel = program(S.VESSEL_VS, S.VESSEL_FS, ['uVP', 'uCam', 'uFwd', 'uFogCol', 'uFogDen', 'uTime', 'uAlpha']);
  const pPts = program(S.POINTS_VS, S.POINTS_FS, ['uView', 'uProj', 'uModel', 'uT', 'uGather', 'uFill', 'uAlpha', 'uFocus', 'uDof', 'uPix', 'uMode']);
  const pLines = program(S.LINES_VS, S.LINES_FS, ['uVP', 'uModel', 'uReveal', 'uAlpha', 'uT']);
  const pDown = program(S.FULLSCREEN_VS, S.DOWN_FS, ['uTex', 'uTexel']);
  const pBlur = program(S.FULLSCREEN_VS, S.BLUR_FS, ['uTex', 'uDir']);
  const pComp = program(S.FULLSCREEN_VS, S.COMPOSITE_FS, ['uScene', 'uBlur', 'uDepth', 'uRes', 'uNear', 'uFar', 'uFocus', 'uDof', 'uBloom', 'uFade', 'uRed', 'uTime', 'uFlash', 'uInvVP', 'uPrevVP', 'uCellNow', 'uCellPrev', 'uMB', 'uTaps', 'uLeak', 'uLeakX', 'uRays', 'uLightUv']);
  const emptyVao = gl.createVertexArray()!;

  /* ── الخلية الرئيسية وبقية الخلايا: نفس الشبكة الهندسية ── */
  const cell = buildCellMesh(Q.cellS, Q.cellPhi);
  const cellPos = buffer(cell.pos), cellNor = buffer(cell.nor);
  const cellIdx = buffer(cell.idx, gl.ELEMENT_ARRAY_BUFFER);
  const cellIdxType = cell.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  const STRIDE = 17;
  const mainInst = new Float32Array(STRIDE);
  const flockInst = new Float32Array(Q.flock * STRIDE);
  const mainBuf = buffer(mainInst, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const flockBuf = buffer(flockInst, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const cellVao = (inst: WebGLBuffer) => {
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    attrib(0, cellPos, 3);
    attrib(1, cellNor, 3);
    for (let i = 0; i < 4; i++) attrib(2 + i, inst, 4, STRIDE * 4, i * 16, 1);
    attrib(6, inst, 1, STRIDE * 4, 64, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cellIdx);
    gl.bindVertexArray(null);
    return v;
  };
  const mainVao = cellVao(mainBuf);
  const flockVao = cellVao(flockBuf);

  /* ── مسار الشريان وجداره ─────────────────────────── */
  const path = new VesselPath([
    [0, 0.2, 9], [0, 0, 4], [0, 0, 0], [0.4, -0.3, -7], [-1.4, 0.5, -16], [1.1, -0.4, -27],
    [-0.3, 0.4, -38], [-1.2, -0.2, -50], [0.6, 0.2, -62], [0, 0, -75],
  ]);
  const s0 = path.arcAtZ(0);
  const originDelta = sub([0, 0, 0], path.at(s0).p);
  const vessel = buildVessel(path, Q.rings, Q.around, TUBE_RADIUS);
  const vesselVao = gl.createVertexArray()!;
  gl.bindVertexArray(vesselVao);
  attrib(0, buffer(vessel.pos), 3);
  attrib(1, buffer(vessel.nor), 3);
  attrib(2, buffer(vessel.uv), 2);
  const vesselIdx = buffer(vessel.idx, gl.ELEMENT_ARRAY_BUFFER);
  const vesselIdxType = vessel.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  gl.bindVertexArray(null);

  /* ── نظام نقاط عام ──────────────────────────────── */
  const pointsVao = (A: Float32Array, B: Float32Array, N: Float32Array, Sx: Float32Array, dynamicA = false) => {
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    const aBuf = buffer(A, gl.ARRAY_BUFFER, dynamicA ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    attrib(0, aBuf, 3);
    attrib(1, buffer(B), 3);
    attrib(2, buffer(N), 3);
    attrib(3, buffer(Sx), 4);
    gl.bindVertexArray(null);
    return { vao: v, aBuf, count: Sx.length / 4 };
  };

  /* 1) جزيئات الفوسفوليبيد: رأس محب للماء + ذيل دهني، في طبقتين (خارجية وداخلية) */
  const mol = (() => {
    const r = rng(11);
    const surf = sampleSurface(Q.molecules, 7);
    const n = Q.molecules * 2;
    const A = new Float32Array(n * 3), B = new Float32Array(n * 3), N = new Float32Array(n * 3), Sx = new Float32Array(n * 4);
    surf.forEach(({ p, n: nn }, i) => {
      const outer = r() < 0.5;
      const dir = r() * Math.PI * 2, el = Math.acos(2 * r() - 1), rad = 1.7 + r() * 2.8;
      const start: V3 = [rad * Math.sin(el) * Math.cos(dir), rad * Math.cos(el) * 0.7, rad * Math.sin(el) * Math.sin(dir)];
      const phi = Math.atan2(p[2], p[0]);
      const delay = 0.5 * (((phi / (Math.PI * 2) + 1) % 1) * 0.8 + r() * 0.2);
      const seed = r();
      const head: V3 = add(p, scale(nn, outer ? 0.02 : -0.05));
      const tail: V3 = add(p, scale(nn, outer ? -0.006 : -0.026));
      [[head, 0, 2.6], [tail, 1, 1.7]].forEach(([pt, kind, size], k) => {
        const j = i * 2 + k;
        const st = k === 0 ? start : add(start, [0.02, -0.03, 0.01]);
        A.set(st, j * 3);
        B.set(pt as V3, j * 3);
        N.set(nn, j * 3);
        Sx.set([seed, size as number, kind as number, delay], j * 4);
      });
    });
    return pointsVao(A, B, N, Sx);
  })();

  /* 2) شبكة السبكترين وعقد الأكتين على السطح الداخلي */
  const spectrin = (() => {
    const r = rng(23);
    const nodes = sampleSurface(Q.nodes, 31).map(({ p, n }) => ({ p: add(p, scale(n, -0.04)), n, top: p[1] >= 0 }));
    const seedNode: V3 = [0.3, 0.2, 0.1];
    const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const reveal = nodes.map((nd) => Math.min(1, dist(nd.p, seedNode) / 2.1) * 0.85 + r() * 0.1);
    const segs: number[] = [], rev: number[] = [];
    const seen = new Set<string>();
    nodes.forEach((a, i) => {
      const near = nodes
        .map((b, j) => ({ j, d: dist(a.p, b.p) }))
        .filter((x) => x.j !== i && x.d < 0.42)
        .sort((x, y) => x.d - y.d)
        .slice(0, 3);
      near.forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (seen.has(key)) return;
        seen.add(key);
        const b = nodes[j];
        const avgN = norm(add(a.n, b.n));
        const wig = (r() - 0.5) * 0.03;
        const pts: V3[] = [0, 0.33, 0.66, 1].map((f) => add(lerp3(a.p, b.p, f), scale(avgN, Math.sin(Math.PI * f) * (0.02 + wig))));
        const rv = Math.min(reveal[i], reveal[j]);
        for (let k = 0; k < 3; k++) {
          segs.push(...pts[k], ...pts[k + 1]);
          rev.push(rv + k * 0.015, rv + (k + 1) * 0.015);
        }
      });
    });
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    attrib(0, buffer(new Float32Array(segs)), 3);
    attrib(1, buffer(new Float32Array(rev)), 1);
    gl.bindVertexArray(null);
    const nB = new Float32Array(nodes.length * 3), nS = new Float32Array(nodes.length * 4);
    nodes.forEach((nd, i) => {
      nB.set(nd.p, i * 3);
      nS.set([r(), 2.3, 6, reveal[i]], i * 4);
    });
    const z = new Float32Array(nodes.length * 3);
    return { vao: v, count: segs.length / 3, nodes: pointsVao(z, nB, z, nS) };
  })();

  /* 3) الهيموغلوبين: رباعي (α2β2) وفي كل سلسلة مجموعة هيم بذرة حديد */
  const hb = (() => {
    const r = rng(41);
    const centers = sampleInterior(Q.hb, 43);
    const tet: V3[] = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]];
    const n = Q.hb * 8;
    const B = new Float32Array(n * 3), Sx = new Float32Array(n * 4);
    let j = 0;
    centers.forEach((c) => {
      const rho = Math.hypot(c[0], c[2]);
      const delay = 0.62 * rho + 0.14 * r();
      const rot = r() * Math.PI;
      tet.forEach((o, k) => {
        const off: V3 = [o[0] * Math.cos(rot) - o[2] * Math.sin(rot), o[1], o[0] * Math.sin(rot) + o[2] * Math.cos(rot)];
        B.set(add(c, scale(off, 0.017)), j * 3);
        Sx.set([r(), 3.4, k % 2 === 0 ? 2 : 3, delay], j * 4);
        j++;
        B.set(add(c, scale(off, 0.028)), j * 3);
        Sx.set([r(), 1.0, 4, delay + 0.04], j * 4);
        j++;
      });
    });
    const z = new Float32Array(n * 3);
    return pointsVao(z, B, z, Sx);
  })();

  /* 4) جسيمات البلازما داخل الشريان (تتحدث كل إطار) */
  const plasma = (() => {
    const r = rng(53);
    const items = Array.from({ length: Q.plasma }, () => {
      const rad = Math.sqrt(r()) * (TUBE_RADIUS * 0.94);
      return { s: s0 - 3 + r() * 18, rad, th: r() * Math.PI * 2, v: 3.2 * (1 - (rad / TUBE_RADIUS) ** 2) + 0.35, w: r() };
    });
    const A = new Float32Array(Q.plasma * 3), Sx = new Float32Array(Q.plasma * 4);
    items.forEach((it, i) => Sx.set([it.w, 1.6 + it.w * 2.6, 5, 0], i * 4));
    const z = new Float32Array(Q.plasma * 3);
    return { ...pointsVao(A, z, z, Sx, true), items, A };
  })();

  /* 5) خلايا الدم الأخرى في التيار: تدفق بوازوي (أسرع في المركز) */
  const flock = (() => {
    const r = rng(67);
    return Array.from({ length: Q.flock }, () => {
      const rad = 0.7 + Math.sqrt(r()) * (TUBE_RADIUS - 1.5);
      return {
        s: s0 - 3 + r() * 20, rad, th: r() * Math.PI * 2,
        v: 2.9 * (1 - (rad / TUBE_RADIUS) ** 2) + 0.4,
        axis: norm([r() - 0.5, r() - 0.5, r() - 0.5]) as V3,
        spin: 0.4 + r() * 1.1, phase: r() * 6.28, tint: 0.74 + r() * 0.2, size: 0.92 + r() * 0.14,
      };
    });
  })();

  /* ── الإطارات الوسيطة (مشهد كامل الدقة + نسخ مصغرة للتمويه) ── */
  type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number; depth?: WebGLTexture };
  let scene: Target | null = null, half: Target | null = null, blurA: Target | null = null, blurB: Target | null = null;
  const makeTex = (w: number, h: number, internal: number, format: number, type: number) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  const makeTarget = (w: number, h: number, withDepth: boolean): Target => {
    const fb = gl.createFramebuffer()!;
    const tex = makeTex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    let depth: WebGLTexture | undefined;
    if (withDepth) {
      depth = makeTex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tex, w, h, depth };
  };
  const freeTarget = (t: Target | null) => {
    if (!t) return;
    gl.deleteFramebuffer(t.fb);
    gl.deleteTexture(t.tex);
    if (t.depth) gl.deleteTexture(t.depth);
  };

  let W = 1, H = 1, pixScale = 1;
  function resize(w: number, h: number, dpr: number) {
    W = Math.max(2, Math.round(w * dpr));
    H = Math.max(2, Math.round(h * dpr));
    canvas.width = W;
    canvas.height = H;
    pixScale = H / 900;
    [scene, half, blurA, blurB].forEach(freeTarget);
    scene = makeTarget(W, H, true);
    half = makeTarget(W >> 1, H >> 1, false);
    blurA = makeTarget(W >> 2, H >> 2, false);
    blurB = makeTarget(W >> 2, H >> 2, false);
  }

  /* ── حالة المشهد عبر الزمن ─────────────────────── */
  const view = new Float32Array(16), proj = new Float32Array(16), vp = new Float32Array(16), model = new Float32Array(16);
  const pView = new Float32Array(16), pProj = new Float32Array(16), prevVP = new Float32Array(16), invVP = new Float32Array(16);
  /** غالق الكاميرا لضبابية الحركة: نحو 180° عند 25 إطاراً في الثانية */
  const SHUTTER = 1 / 50;

  const travel = (t: number) => {
    const u = Math.max(0, t - T.launch);
    return u < 1.6 ? 0.75 * u * u : 1.92 + 2.4 * (u - 1.6);
  };
  const orientation = (t: number): Q => {
    const u = Math.max(0, t - T.launch);
    const tumble = u < 1 ? 0.35 * u * u : 0.35 + 0.7 * (u - 1);
    return qMul(qAxis([0.7, 0.2, 0.68], tumble), qMul(qAxis([0, 1, 0], 0.22 * t), qAxis([1, 0, 0], 0.5 + 0.22 * Math.sin(0.35 * t))));
  };
  /** الخلية الرئيسية — نفسها من أول ثانية حتى النهاية: موضعها واتجاهها وإطار المسار عندها */
  const cellAt = (t: number): CellInfo => {
    const f = path.at(s0 + travel(t));
    return { p: add(f.p, originDelta), f, q: orientation(t) };
  };
  const setCamera = (c: CamOut, v: Float32Array, pr: Float32Array, out: Float32Array) => {
    lookAt(v, c.eye, c.target, c.up);
    const aspect = W / H;
    const portrait = aspect < 1 ? 1 + 0.9 * (1 - aspect) : 1; // شاشات الجوال الطولية: مجال رؤية أوسع
    perspective(pr, Math.min(c.fov * portrait, 1.6), aspect, NEAR, FAR);
    mul(out, pr, v);
  };
  const project = (m: Float32Array, p: V3): [number, number, number] => {
    const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
    const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
    const w4 = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return [(x / w4) * 0.5 + 0.5, (y / w4) * 0.5 + 0.5, w4];
  };

  function render(wall: number) {
    if (!scene || !half || !blurA || !blurB) return;
    // Speed Ramping: نحوّل الزمن الحقيقي إلى زمن القصة
    const t = storyAt(wall);
    const tPrev = storyAt(Math.max(0, wall - SHUTTER));
    const w = sstep(T.vessel[0], T.vessel[1], t);

    const cs = cellAt(t), cellPrev = cellAt(tPrev);
    const fr = cs.f;
    const cellP = cs.p;
    const sMain = s0 + travel(t);
    trs(model, 0, cs.q, cellP, 1);

    /* الكاميرا السينمائية: اللقطة الحالية واللقطة قبل جزء من الثانية (لضبابية الحركة) */
    const cam = cameraAt(t, cs);
    const camPrev = cameraAt(tPrev, cellPrev);
    setCamera(cam, view, proj, vp);
    setCamera(camPrev, pView, pProj, prevVP);
    invert(invVP, vp);
    const eye = cam.eye;
    // التركيز على السطح الأقرب للخلية لا على مركزها، فتبقى حادة في اللقطات القريبة
    const camDist = Math.hypot(eye[0] - cellP[0], eye[1] - cellP[1], eye[2] - cellP[2]);
    const focus = Math.max(0.3, camDist - mix(0.25, 0.7, sstep(1.2, 3.0, camDist)));

    const fogCol: V3 = lerp3([0.03, 0.008, 0.012], [0.2, 0.022, 0.04], w);
    const fogDen = mix(0.015, 0.085, w);
    // إضاءة مفتاحية ثابتة بالنسبة للشريان (أعلى/جانب/خلف) كإضاءة استوديو السيارات، لا تتبع الكاميرا
    const keyJ = norm(add(add(scale(fr.n, 2.4), scale(fr.b, -1.3)), scale(fr.t, -0.9)));
    const L = norm(lerp3([-0.45, 0.75, 0.5], keyJ, w));
    const lightAhead = project(vp, path.at(sMain + 26).p);

    /* قيم المراحل */
    const gather = sstep(T.gather[0], T.gather[1], t);
    const memOp = sstep(T.membrane[0], T.membrane[1], t);
    const fill = sstep(T.opaque[0], T.opaque[1], t);
    const molA = sstep(0.2, 1.3, t) * (1 - sstep(T.moleculesOut[0], T.moleculesOut[1], t));
    const specRev = sstep(T.spectrin[0], T.spectrin[1], t);
    const specA = sstep(T.spectrin[0], T.spectrin[0] + 0.4, t) * (1 - sstep(T.spectrinOut[0], T.spectrinOut[1], t));
    const hbFill = sstep(T.hemoglobin[0], T.hemoglobin[1], t);
    // توهّج حافة الخلية الرئيسية يميزها عن بقية الخلايا طوال الرحلة
    const glow = Math.exp(-(((t - T.flash) / 0.45) ** 2)) * 0.9 + 0.16 * w;
    const flash = Math.exp(-(((t - T.flash) / 0.18) ** 2)) * 0.12 + cam.flash;

    /* ── المشهد ── */
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
    gl.viewport(0, 0, W, H);
    // قناة ألفا = تصنيف الحركة: 0 ثابت (الجدار والخلفية)، 1 يتحرك مع تيار الدم
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    gl.useProgram(pBg.p);
    gl.uniform1f(pBg.u.uTime, t);
    gl.uniform1f(pBg.u.uAspect, W / H);
    gl.uniform1f(pBg.u.uBeam, 1 - w);
    gl.uniform3fv(pBg.u.uFogCol, fogCol);
    gl.bindVertexArray(emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    // جدار الشريان
    if (w > 0.001) {
      const solid = w > 0.995;
      // نكتب العمق دائماً حتى لا تظهر طبقات الجدار البعيدة أثناء الظهور التدريجي
      gl.depthMask(true);
      void solid;
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ZERO);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(pVessel.p);
      gl.uniformMatrix4fv(pVessel.u.uVP, false, vp);
      gl.uniform3fv(pVessel.u.uCam, eye);
      gl.uniform3fv(pVessel.u.uFwd, fr.t);
      gl.uniform3fv(pVessel.u.uFogCol, fogCol);
      gl.uniform1f(pVessel.u.uFogDen, fogDen);
      gl.uniform1f(pVessel.u.uTime, t);
      gl.uniform1f(pVessel.u.uAlpha, w);
      gl.bindVertexArray(vesselVao);
      gl.drawElements(gl.TRIANGLES, vessel.idx.length, vesselIdxType, 0);
    }

    // إعدادات مشتركة لبرنامج الخلايا
    gl.useProgram(pCell.p);
    gl.uniformMatrix4fv(pCell.u.uVP, false, vp);
    gl.uniform3fv(pCell.u.uCam, eye);
    gl.uniform3fv(pCell.u.uL, L);
    gl.uniform3fv(pCell.u.uFogCol, fogCol);
    gl.uniform1f(pCell.u.uFogDen, fogDen);
    gl.uniform3fv(pCell.u.uFwd, w > 0.5 ? fr.t : L);
    gl.uniform1f(pCell.u.uEnv, mix(0.35, 1, w));

    // خلايا التيار (تظهر مع الشريان)
    const appear = sstep(T.vessel[0] + 0.2, T.vessel[1] + 0.3, t);
    if (appear > 0.001) {
      const elapsed = Math.max(0, t - (T.launch - 0.4));
      flock.forEach((c, i) => {
        let rel = c.s + c.v * elapsed - sMain;
        rel = ((((rel + 4) % 20) + 20) % 20) - 4;
        const f = path.at(sMain + rel);
        let rad = c.rad;
        if (Math.abs(rel) < 1.7 && rad < 1.8) rad = 1.8;
        const dir = add(scale(f.n, Math.cos(c.th)), scale(f.b, Math.sin(c.th)));
        const p = add(f.p, scale(dir, rad));
        const camD = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);
        // ممر بصري خالٍ بين الكاميرا والخلية الرئيسية، مع السماح بمرور الخلايا قرب الكاميرا في لقطات FPV
        const seg = sub(cellP, eye), rel2 = sub(p, eye);
        const k = Math.max(0, Math.min(1, (rel2[0] * seg[0] + rel2[1] * seg[1] + rel2[2] * seg[2]) / (seg[0] ** 2 + seg[1] ** 2 + seg[2] ** 2 || 1)));
        const segD = Math.hypot(rel2[0] - seg[0] * k, rel2[1] - seg[1] * k, rel2[2] - seg[2] * k);
        const sc = appear * sstep(1.12, 1.55, camD) * (k > 0.02 && k < 0.98 ? sstep(0.95, 1.4, segD) : 1) * c.size;
        trs(flockInst, i * STRIDE, qMul(qAxis(c.axis, c.spin * t + c.phase), qAxis([1, 0, 0], 1.2)), p, sc);
        flockInst[i * STRIDE + 16] = c.tint;
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, flockBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, flockInst);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.uniform1f(pCell.u.uOpacity, 1);
      gl.uniform1f(pCell.u.uFill, 1);
      gl.uniform1f(pCell.u.uGlow, 0);
      gl.bindVertexArray(flockVao);
      gl.drawElementsInstanced(gl.TRIANGLES, cell.idx.length, cellIdxType, 0, Q.flock);
    }

    mainInst.set(model, 0);
    mainInst[16] = 1.0;
    gl.bindBuffer(gl.ARRAY_BUFFER, mainBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mainInst);

    const opaque = fill > 0.985 && memOp > 0.985;
    if (opaque) {
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.uniform1f(pCell.u.uOpacity, 1);
      gl.uniform1f(pCell.u.uFill, 1);
      gl.uniform1f(pCell.u.uGlow, glow);
      gl.bindVertexArray(mainVao);
      gl.drawElements(gl.TRIANGLES, cell.idx.length, cellIdxType, 0);
    }

    // نقاط داخل الخلية (هيموغلوبين، عقد أكتين) وخيوط السبكترين — إضافية
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    const pix = 6.5 * Math.min(pixScale, 1.25);
    const pointsCommon = (mode: number, alpha: number, extra: () => void) => {
      gl.useProgram(pPts.p);
      gl.uniformMatrix4fv(pPts.u.uView, false, view);
      gl.uniformMatrix4fv(pPts.u.uProj, false, proj);
      gl.uniformMatrix4fv(pPts.u.uModel, false, model);
      gl.uniform1f(pPts.u.uT, t);
      gl.uniform1f(pPts.u.uAlpha, alpha);
      gl.uniform1f(pPts.u.uFocus, focus);
      gl.uniform1f(pPts.u.uDof, mix(0.45, 0.35, w));
      gl.uniform1f(pPts.u.uPix, pix);
      gl.uniform1i(pPts.u.uMode, mode);
      extra();
    };

    if (!opaque && hbFill > 0.001) {
      pointsCommon(1, 0.62, () => gl.uniform1f(pPts.u.uFill, hbFill));
      gl.bindVertexArray(hb.vao);
      gl.drawArrays(gl.POINTS, 0, hb.count);
    }
    if (specA > 0.001) {
      gl.useProgram(pLines.p);
      gl.uniformMatrix4fv(pLines.u.uVP, false, vp);
      gl.uniformMatrix4fv(pLines.u.uModel, false, model);
      gl.uniform1f(pLines.u.uReveal, specRev * 1.1);
      gl.uniform1f(pLines.u.uAlpha, specA * 0.9);
      gl.uniform1f(pLines.u.uT, t);
      gl.bindVertexArray(spectrin.vao);
      gl.drawArrays(gl.LINES, 0, spectrin.count);
      pointsCommon(1, specA, () => gl.uniform1f(pPts.u.uFill, specRev * 1.1));
      gl.bindVertexArray(spectrin.nodes.vao);
      gl.drawArrays(gl.POINTS, 0, spectrin.nodes.count);
    }

    // الغشاء الشفاف قبل اكتمال الخلية: الوجه الخلفي ثم الأمامي
    if (!opaque && memOp > 0.001) {
      gl.useProgram(pCell.p);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
      gl.uniform1f(pCell.u.uOpacity, memOp);
      gl.uniform1f(pCell.u.uFill, fill);
      gl.uniform1f(pCell.u.uGlow, glow);
      gl.bindVertexArray(mainVao);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.drawElements(gl.TRIANGLES, cell.idx.length, cellIdxType, 0);
      gl.cullFace(gl.BACK);
      gl.drawElements(gl.TRIANGLES, cell.idx.length, cellIdxType, 0);
      gl.disable(gl.CULL_FACE);
    }

    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    if (molA > 0.001) {
      pointsCommon(0, molA, () => gl.uniform1f(pPts.u.uGather, gather));
      gl.bindVertexArray(mol.vao);
      gl.drawArrays(gl.POINTS, 0, mol.count);
    }

    // جسيمات البلازما
    if (appear > 0.001) {
      const elapsed = Math.max(0, t - (T.launch - 0.6));
      plasma.items.forEach((it, i) => {
        let rel = it.s + it.v * elapsed - sMain;
        rel = ((((rel + 3) % 16) + 16) % 16) - 3;
        const f = path.at(sMain + rel);
        const wob = 0.08 * Math.sin(t * 1.3 + it.w * 20);
        const dir = add(scale(f.n, Math.cos(it.th + wob)), scale(f.b, Math.sin(it.th + wob)));
        plasma.A.set(add(f.p, scale(dir, it.rad)), i * 3);
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, plasma.aBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, plasma.A);
      pointsCommon(2, appear * 0.55, () => undefined);
      gl.bindVertexArray(plasma.vao);
      gl.drawArrays(gl.POINTS, 0, plasma.count);
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);

    /* ── المعالجة اللاحقة ── */
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(emptyVao);
    const pass = (target: Target | null, prog: Prog, setup: () => void) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
      gl.viewport(0, 0, target ? target.w : W, target ? target.h : H);
      gl.useProgram(prog.p);
      setup();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const bind = (unit: number, tex: WebGLTexture, loc: WebGLUniformLocation | null) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(loc, unit);
    };
    pass(half, pDown, () => { bind(0, scene!.tex, pDown.u.uTex); gl.uniform2f(pDown.u.uTexel, 1 / W, 1 / H); });
    pass(blurA, pDown, () => { bind(0, half!.tex, pDown.u.uTex); gl.uniform2f(pDown.u.uTexel, 2 / W, 2 / H); });
    for (let i = 0; i < 2; i++) {
      pass(blurB, pBlur, () => { bind(0, blurA!.tex, pBlur.u.uTex); gl.uniform2f(pBlur.u.uDir, (1 + i) / blurA!.w, 0); });
      pass(blurA, pBlur, () => { bind(0, blurB!.tex, pBlur.u.uTex); gl.uniform2f(pBlur.u.uDir, 0, (1 + i) / blurA!.h); });
    }
    pass(null, pComp, () => {
      bind(0, scene!.tex, pComp.u.uScene);
      bind(1, blurA!.tex, pComp.u.uBlur);
      bind(2, scene!.depth!, pComp.u.uDepth);
      gl.uniform2f(pComp.u.uRes, W, H);
      gl.uniform1f(pComp.u.uNear, NEAR);
      gl.uniform1f(pComp.u.uFar, FAR);
      gl.uniform1f(pComp.u.uFocus, focus);
      gl.uniform1f(pComp.u.uDof, mix(0.55, 0.9, w));
      gl.uniformMatrix4fv(pComp.u.uInvVP, false, invVP);
      gl.uniformMatrix4fv(pComp.u.uPrevVP, false, prevVP);
      gl.uniform3fv(pComp.u.uCellNow, cellP);
      gl.uniform3fv(pComp.u.uCellPrev, cellPrev.p);
      gl.uniform1f(pComp.u.uMB, wall > SHUTTER ? 1 : 0);
      gl.uniform1i(pComp.u.uTaps, quality === 'high' ? 8 : 5);
      gl.uniform1f(pComp.u.uLeak, cam.leak);
      gl.uniform1f(pComp.u.uLeakX, cam.leakX);
      gl.uniform1f(pComp.u.uRays, lightAhead[2] > 0 ? cam.rays : 0);
      gl.uniform2f(pComp.u.uLightUv, lightAhead[0], lightAhead[1]);
      gl.uniform1f(pComp.u.uBloom, 0.85);
      gl.uniform1f(pComp.u.uFade, sstep(T.fadeIn[0], T.fadeIn[1], t));
      gl.uniform1f(pComp.u.uRed, sstep(T.red[0], T.red[1], t));
      gl.uniform1f(pComp.u.uTime, t);
      gl.uniform1f(pComp.u.uFlash, flash);
    });
  }

  return {
    render,
    resize,
    dispose: () => {
      [scene, half, blurA, blurB].forEach(freeTarget);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export const halfThicknessForTests = halfThickness;
