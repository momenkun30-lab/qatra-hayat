/**
 * مشهد مجرى الدم خلف النص التعريفي في القسم الرئيسي (WebGL2).
 * يعيد استخدام نموذج خلية الدم الحمراء (Evans–Fung) وبرامج الإضاءة نفسها من الافتتاحية السينمائية
 * حتى يبقى الشكل واحداً في كل الموقع.
 *
 * الحركة واقعية: الخلايا تجري داخل وعاء أسطواني بتدفق صفائحي (Poiseuille):
 * الأسرع في محور الوعاء والأبطأ قرب الجدار، مع دوران وتمايل خفيف لكل خلية.
 */
import { buildCellMesh } from '../cinematic/geometry';
import { BG_FS, CELL_FS, CELL_VS, FULLSCREEN_VS } from '../cinematic/shaders';
import { lookAt, mul, norm, perspective, qAxis, qMul, rng, trs, type Q, type V3 } from '../cinematic/math';
import type { Quality } from '../cinematic/support';

export type Bloodstream = {
  start: () => void;
  stop: () => void;
  resize: () => void;
  destroy: () => void;
};

type Cell = {
  y: number;
  z: number;
  x: number;
  speed: number;
  axis: V3;
  spin: number;
  angle: number;
  base: Q;
  wobble: number;
  phase: number;
  scale: number;
  tint: number;
};

/** نصف قطر الوعاء (بوحدات نصف قطر الخلية) ومركزه أمام الكاميرا */
const VESSEL_R = 9;
const VESSEL_Z = -17;
const SPAN_X = 26;
const FOG: V3 = [0.11, 0.012, 0.024];

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
  return p;
}

export function createBloodstream(canvas: HTMLCanvasElement, quality: Quality, onLost: () => void): Bloodstream {
  const high = quality === 'high';
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: high,
    depth: true,
    powerPreference: 'low-power',
    preserveDrawingBuffer: false,
  });
  if (!gl) throw new Error('webgl2');

  const cellProg = compile(gl, CELL_VS, CELL_FS);
  const bgProg = compile(gl, FULLSCREEN_VS, BG_FS);
  const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);

  /* ── شبكة الخلية ── */
  const mesh = buildCellMesh(high ? 28 : 18, high ? 40 : 26);
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  const pb = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, pb);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.pos, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const nb = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, nb);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.nor, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer()!;
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
  const idxType = mesh.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;

  /* ── الخلايا: توزيع داخل مقطع الوعاء الدائري ── */
  const count = high ? 64 : 34;
  const r = rng(20261213);
  const cells: Cell[] = [];
  for (let i = 0; i < count; i++) {
    const rad = VESSEL_R * Math.sqrt(r()) * 0.92;
    const th = r() * Math.PI * 2;
    const y = Math.cos(th) * rad;
    const z = VESSEL_Z + Math.sin(th) * rad;
    const radial = rad / VESSEL_R;
    cells.push({
      y,
      z,
      x: (r() * 2 - 1) * SPAN_X,
      // تدفق صفائحي: السرعة تقل مع البعد عن محور الوعاء
      speed: 2.4 * (1 - radial * radial) + 0.35 + r() * 0.25,
      axis: norm([r() - 0.5, r() - 0.5, r() - 0.5]),
      spin: (r() - 0.5) * 0.9,
      angle: r() * Math.PI * 2,
      base: qMul(qAxis([1, 0, 0], r() * Math.PI), qAxis([0, 0, 1], (r() - 0.5) * 1.2)),
      wobble: 0.15 + r() * 0.35,
      phase: r() * Math.PI * 2,
      scale: 0.92 + r() * 0.2,
      tint: 0.82 + r() * 0.3,
    });
  }

  const inst = new Float32Array(count * 17);
  const mats = new Float32Array(16);
  const ib2 = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, ib2);
  gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  const stride = 17 * 4;
  for (let k = 0; k < 4; k++) {
    gl.enableVertexAttribArray(2 + k);
    gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, stride, k * 16);
    gl.vertexAttribDivisor(2 + k, 1);
  }
  gl.enableVertexAttribArray(6);
  gl.vertexAttribPointer(6, 1, gl.FLOAT, false, stride, 64);
  gl.vertexAttribDivisor(6, 1);
  gl.bindVertexArray(null);

  const bgVao = gl.createVertexArray()!;

  /* ── الكاميرا والإضاءة ── */
  const proj = new Float32Array(16);
  const view = new Float32Array(16);
  const vp = new Float32Array(16);
  const cam: V3 = [0, 0.6, 0];
  const L = norm([-0.45, 0.75, 0.55]);

  let width = 0, height = 0;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, high ? 1.6 : 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (w === width && h === height) return;
    width = canvas.width = w;
    height = canvas.height = h;
    const aspect = w / h;
    // على الشاشات الطويلة (الهاتف) نوسّع زاوية الرؤية قليلاً حتى يبقى المجرى ممتلئاً
    perspective(proj, aspect < 1 ? 1.05 : 0.8, aspect, 0.5, 80);
  };

  let raf = 0;
  let running = false;
  let last = 0;
  let t = 0;
  const minDt = high ? 0 : 1 / 32;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    if (dt < minDt && last) return;
    last = now;
    t += dt;
    draw(dt);
  };

  const draw = (dt: number) => {
    resize();
    gl.viewport(0, 0, width, height);
    const aspect = width / height;

    // انجراف بطيء للكاميرا كأنها تطفو داخل الوعاء
    const target: V3 = [Math.sin(t * 0.07) * 0.8, Math.sin(t * 0.11) * 0.4, VESSEL_Z];
    cam[0] = Math.sin(t * 0.05) * 0.6;
    cam[1] = 0.6 + Math.sin(t * 0.09) * 0.25;
    lookAt(view, cam, target, [0, 1, 0]);
    mul(vp, proj, view);

    /* الخلفية: عمق الوعاء مع أشعة ضوء سينمائية */
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.useProgram(bgProg);
    gl.uniform1f(U(bgProg, 'uTime'), t);
    gl.uniform1f(U(bgProg, 'uAspect'), aspect);
    gl.uniform1f(U(bgProg, 'uBeam'), 1);
    gl.uniform3fv(U(bgProg, 'uFogCol'), FOG);
    gl.bindVertexArray(bgVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* الخلايا: من اليمين إلى اليسار مع اتجاه القراءة */
    const halfW = SPAN_X;
    for (let i = 0; i < count; i++) {
      const c = cells[i];
      c.x -= c.speed * dt;
      if (c.x < -halfW) c.x += halfW * 2;
      c.angle += c.spin * dt;
      const q = qMul(qAxis(c.axis, c.angle), c.base);
      const y = c.y + Math.sin(t * 0.8 + c.phase) * c.wobble;
      const z = c.z + Math.cos(t * 0.6 + c.phase) * c.wobble * 0.6;
      trs(mats, 0, q, [c.x, y, z], c.scale);
      inst.set(mats, i * 17);
      inst[i * 17 + 16] = c.tint;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, ib2);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst);

    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.useProgram(cellProg);
    gl.uniformMatrix4fv(U(cellProg, 'uVP'), false, vp);
    gl.uniform3fv(U(cellProg, 'uCam'), cam);
    gl.uniform3fv(U(cellProg, 'uL'), L);
    gl.uniform3fv(U(cellProg, 'uFogCol'), FOG);
    gl.uniform3fv(U(cellProg, 'uFwd'), [0, 0, -1]);
    gl.uniform1f(U(cellProg, 'uFogDen'), 0.055);
    gl.uniform1f(U(cellProg, 'uOpacity'), 1);
    gl.uniform1f(U(cellProg, 'uFill'), 1);
    gl.uniform1f(U(cellProg, 'uGlow'), 0.18);
    gl.uniform1f(U(cellProg, 'uEnv'), 0.65);
    gl.bindVertexArray(vao);
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.idx.length, idxType, 0, count);
    gl.bindVertexArray(null);
  };

  const lost = (e: Event) => {
    e.preventDefault();
    stop();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', lost);

  const start = () => {
    if (running) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  resize();
  draw(0);

  return {
    start,
    stop,
    resize,
    destroy: () => {
      stop();
      canvas.removeEventListener('webglcontextlost', lost);
      gl.deleteBuffer(pb);
      gl.deleteBuffer(nb);
      gl.deleteBuffer(ib);
      gl.deleteBuffer(ib2);
      gl.deleteVertexArray(vao);
      gl.deleteVertexArray(bgVao);
      gl.deleteProgram(cellProg);
      gl.deleteProgram(bgProg);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
