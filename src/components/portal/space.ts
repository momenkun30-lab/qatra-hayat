/**
 * رسم الفضاء لبوابة الزمن (Canvas 2D، بلا مكتبات).
 * - drawGalaxy / drawStars: تُرسم مرة واحدة فقط، ثم يحرّكها CSS بالدوران والإزاحة (transform)
 *   فلا يُعاد رسم أي شيء أثناء الحركة، وهذا آمن لذاكرة رسوميات الهواتف.
 * - createWarp: مشهد السفر عبر الزمن (نجوم تتحول إلى خطوط ضوء، حلقات زمن تندفع، ثم ضوء أبيض)،
 *   يعمل فقط خلال ثوانٍ العبور ويتوقف ويُحذف بعدها.
 */

type RNG = () => number;
function rng(seed: number): RNG {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gauss = (r: RNG) => (r() + r() + r() + r() - 2) / 2;

function fit(canvas: HTMLCanvasElement, maxDpr: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  canvas.width = w;
  canvas.height = h;
  return { ctx: canvas.getContext('2d')!, w, h, dpr };
}

/** مجرة حلزونية بأذرع ملونة (ذهبي في المركز، بنفسجي وأزرق وأخضر في الأذرع) */
export function drawGalaxy(canvas: HTMLCanvasElement) {
  const { ctx, w, h } = fit(canvas, 1.5);
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.48;
  const r = rng(2026);
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';

  // توهج النواة
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.5);
  core.addColorStop(0, 'rgba(255,246,214,0.95)');
  core.addColorStop(0.12, 'rgba(252,211,80,0.55)');
  core.addColorStop(0.4, 'rgba(160,70,200,0.24)');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, w, h);

  const palette = [
    [255, 236, 190],
    [190, 150, 255],
    [120, 190, 255],
    [255, 140, 220],
    [110, 230, 170],
  ];
  const arms = 3;
  const count = Math.round(Math.min(7500, (w * h) / 32));
  for (let i = 0; i < count; i++) {
    const arm = i % arms;
    const t = Math.pow(r(), 0.75); // كثافة أعلى قرب المركز
    const radius = t * R;
    const angle = arm * ((Math.PI * 2) / arms) + t * 4.4 + gauss(r) * (0.35 - t * 0.18);
    const x = cx + Math.cos(angle) * radius + gauss(r) * R * 0.03;
    const y = cy + Math.sin(angle) * radius * 0.62 + gauss(r) * R * 0.025; // مائلة قليلاً
    const c = t < 0.18 ? palette[0] : palette[1 + Math.floor(r() * 4)];
    const a = (1 - t) * 0.7 + 0.2;
    const s = r() < 0.04 ? 1.8 : r() * 1.1 + 0.35;
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
    ctx.fillRect(x, y, s, s);
  }
  // سُحب سديمية خفيفة على الأذرع
  for (let i = 0; i < 26; i++) {
    const t = 0.2 + r() * 0.75;
    const arm = i % arms;
    const angle = arm * ((Math.PI * 2) / arms) + t * 4.4;
    const x = cx + Math.cos(angle) * t * R;
    const y = cy + Math.sin(angle) * t * R * 0.62;
    const c = palette[1 + (i % 4)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, R * 0.16);
    g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0.2)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - R * 0.16, y - R * 0.16, R * 0.32, R * 0.32);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** نجوم ثابتة بأحجام وألوان مختلفة (تتلألأ بطبقتين عبر CSS) */
export function drawStars(canvas: HTMLCanvasElement, seed: number, density = 1) {
  const { ctx, w, h, dpr } = fit(canvas, 1.5);
  const r = rng(seed);
  ctx.clearRect(0, 0, w, h);
  const n = Math.round(((w * h) / (dpr * dpr) / 2600) * density);
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = r() * h;
    const big = r() < 0.08;
    const size = (big ? 1.6 + r() * 1.4 : 0.5 + r() * 0.9) * dpr;
    const hue = r();
    const color = hue < 0.6 ? '255,255,255' : hue < 0.75 ? '252,226,150' : hue < 0.9 ? '170,200,255' : '200,170,255';
    ctx.fillStyle = `rgba(${color},${(0.45 + r() * 0.55).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    if (big) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 5);
      g.addColorStop(0, `rgba(${color},0.35)`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - size * 5, y - size * 5, size * 10, size * 10);
    }
  }
}

/** مراحل العبور بالثواني من بدايته */
export const WARP_TIMING = { read: 0.7, warp: 5.4, flash: 8.0, end: 9.0 };

/**
 * مشهد السفر عبر الزمن. السرعة تتصاعد: انجراف هادئ أثناء قراءة الرسالة،
 * ثم اندفاع تتحول فيه النجوم إلى خطوط ضوء وتمر حلقات الزمن، ثم ضوء أبيض ناصع.
 */
export function createWarp(canvas: HTMLCanvasElement, reduced: boolean) {
  const mobile = Math.min(window.innerWidth, window.innerHeight) < 600;
  let { ctx, w, h, dpr } = fit(canvas, mobile ? 1.25 : 1.6);
  const r = rng(7);
  const N = reduced ? 160 : mobile ? 420 : 700;
  const colors = ['255,255,255', '255,255,255', '252,211,80', '120,200,255', '200,160,255', '110,230,170'];
  const stars = Array.from({ length: N }, () => ({ x: (r() - 0.5) * 2, y: (r() - 0.5) * 2, z: r() * 0.95 + 0.05, c: colors[Math.floor(r() * colors.length)] }));
  const rings = Array.from({ length: 7 }, (_, i) => ({ z: 0.15 + i * 0.13 }));
  let raf = 0;
  let start = 0;
  let last = 0;

  const speedAt = (t: number) => {
    if (reduced) return 0.02;
    if (t < WARP_TIMING.warp) return 0.035; // انجراف هادئ أثناء القراءة
    const k = Math.min(1, (t - WARP_TIMING.warp) / (WARP_TIMING.flash - WARP_TIMING.warp));
    return 0.035 + k * k * 2.6; // تسارع حتى سرعة الضوء
  };

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (!start) start = now;
    const t = (now - start) / 1000;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    const v = speedAt(t);
    const warpK = Math.max(0, Math.min(1, (t - WARP_TIMING.warp) / (WARP_TIMING.flash - WARP_TIMING.warp)));
    const cx = w / 2;
    const cy = h * 0.42;
    const f = Math.min(w, h) * 0.6;

    // أثر خفيف يرسم خطوط الضوء، ويتلاشى نحو الشفافية فتظهر سُدُم الخلفية
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${(0.5 - warpK * 0.32).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // نفق ضوئي ملوّن في المركز يتسع مع السرعة
    const tunnel = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * (0.25 + warpK * 0.55));
    tunnel.addColorStop(0, `rgba(255,255,255,${(0.08 + warpK * 0.45).toFixed(3)})`);
    tunnel.addColorStop(0.25, `rgba(120,90,255,${(0.06 + warpK * 0.18).toFixed(3)})`);
    tunnel.addColorStop(0.55, `rgba(66,194,84,${(0.03 + warpK * 0.1).toFixed(3)})`);
    tunnel.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = tunnel;
    ctx.fillRect(0, 0, w, h);

    // النجوم: كلما زادت السرعة طال الخط
    ctx.lineCap = 'round';
    for (const s of stars) {
      const pz = s.z;
      s.z -= v * dt * (0.6 + (1 - s.z));
      if (s.z <= 0.02) {
        s.x = (r() - 0.5) * 2;
        s.y = (r() - 0.5) * 2;
        s.z = 1;
        continue;
      }
      const x1 = cx + (s.x / pz) * f * 0.5;
      const y1 = cy + (s.y / pz) * f * 0.5;
      const x2 = cx + (s.x / s.z) * f * 0.5;
      const y2 = cy + (s.y / s.z) * f * 0.5;
      const a = Math.min(1, (1 - s.z) * 1.3);
      ctx.strokeStyle = `rgba(${s.c},${a.toFixed(3)})`;
      ctx.lineWidth = Math.max(0.6, (1 - s.z) * 2.4) * dpr;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2 + (x2 === x1 ? 0.5 : 0), y2);
      ctx.stroke();
    }

    // حلقات الزمن: علامات ساعة تندفع نحونا أثناء العبور
    if (warpK > 0) {
      for (const ring of rings) {
        ring.z -= v * dt * 0.6;
        if (ring.z <= 0.05) ring.z += 0.91;
        const rad = (0.12 / ring.z) * f;
        if (rad > Math.max(w, h)) continue;
        const a = Math.min(0.7, (1 - ring.z) * warpK);
        ctx.strokeStyle = `rgba(252,211,80,${a.toFixed(3)})`;
        ctx.lineWidth = Math.max(1, rad * 0.012);
        ctx.setLineDash([rad * 0.05, rad * 0.11]);
        ctx.beginPath();
        ctx.arc(cx, cy, rad, t * 0.8, t * 0.8 + Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // الضوء الأبيض الناصع في النهاية
    if (t >= WARP_TIMING.flash) {
      const k = Math.min(1, (t - WARP_TIMING.flash) / (WARP_TIMING.end - WARP_TIMING.flash));
      ctx.globalCompositeOperation = 'source-over';
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * (0.2 + k * 1.2));
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(Math.min(0.99, 0.35 + k * 0.6), `rgba(255,255,255,${Math.min(1, k * 1.4).toFixed(3)})`);
      g.addColorStop(1, `rgba(255,255,255,${(k * k).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
  };

  const onResize = () => {
    ({ ctx, w, h, dpr } = fit(canvas, mobile ? 1.25 : 1.6));
  };
  window.addEventListener('resize', onResize);
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', onResize);
  };
}
