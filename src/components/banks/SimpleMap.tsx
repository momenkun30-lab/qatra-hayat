'use client';

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { Minus, Plus } from 'lucide-react';

/**
 * خريطة OpenStreetMap خفيفة بلا مكتبات: بلاطات، علامات، سحب بإصبع، تكبير بإصبعين أو العجلة،
 * وتحريك وتقريب سلس (flyTo / fitBounds). الإسقاط Web Mercator مثل Leaflet تماماً.
 */
export type MapPoint = { id: string; lat: number; lng: number; title: string };
export type MapHandle = {
  flyTo: (lat: number, lng: number, zoom: number) => void;
  fitPoints: (pts: { lat: number; lng: number }[], maxZoom?: number) => void;
};

const TILE = 256;
const MIN_Z = 4;
const MAX_Z = 17;
const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

type Cam = { x: number; y: number; z: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function project(lat: number, lng: number): { x: number; y: number } {
  const s = Math.sin((clamp(lat, -85, 85) * Math.PI) / 180);
  return { x: (lng + 180) / 360, y: 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI) };
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export default function SimpleMap({
  points,
  selected,
  onSelect,
  handleRef,
  initial,
  className = '',
}: {
  points: MapPoint[];
  selected: string | null;
  onSelect: (id: string) => void;
  handleRef?: MutableRefObject<MapHandle | null>;
  initial: { lat: number; lng: number; zoom: number };
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const cam = useRef<Cam>({ ...project(initial.lat, initial.lng), z: initial.zoom });
  const size = useRef({ w: 0, h: 0 });
  const anim = useRef(0);
  const [, setTick] = useState(0);
  const redraw = useCallback(() => setTick((t) => (t + 1) % 1e9), []);

  const set = useCallback(
    (c: Cam) => {
      const z = clamp(c.z, MIN_Z, MAX_Z);
      cam.current = { x: clamp(c.x, 0, 1), y: clamp(c.y, 0, 1), z };
      redraw();
    },
    [redraw],
  );

  // حجم الحاوية
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      size.current = { w: el.clientWidth, h: el.clientHeight };
      redraw();
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [redraw]);

  const stop = () => cancelAnimationFrame(anim.current);

  /** تحريك سلس: يبتعد قليلاً ثم يقترب، كما في flyTo */
  const flyToCam = useCallback(
    (to: Cam) => {
      stop();
      const from = { ...cam.current };
      const { w } = size.current;
      const scale = TILE * Math.pow(2, Math.min(from.z, to.z));
      const distPx = Math.hypot(to.x - from.x, to.y - from.y) * scale;
      const bump = clamp(Math.log2(1 + distPx / Math.max(320, w)) * 0.9, 0, 3);
      const dur = clamp(700 + distPx * 0.25, 800, 1700);
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        const e = ease(p);
        set({
          x: from.x + (to.x - from.x) * e,
          y: from.y + (to.y - from.y) * e,
          z: from.z + (to.z - from.z) * e - bump * Math.sin(Math.PI * p),
        });
        if (p < 1) anim.current = requestAnimationFrame(step);
      };
      anim.current = requestAnimationFrame(step);
    },
    [set],
  );

  useEffect(() => {
    if (!handleRef) return;
    handleRef.current = {
      flyTo: (lat, lng, zoom) => flyToCam({ ...project(lat, lng), z: zoom }),
      fitPoints: (pts, maxZoom = 12) => {
        if (pts.length === 0) return;
        const ps = pts.map((p) => project(p.lat, p.lng));
        const minX = Math.min(...ps.map((p) => p.x)), maxX = Math.max(...ps.map((p) => p.x));
        const minY = Math.min(...ps.map((p) => p.y)), maxY = Math.max(...ps.map((p) => p.y));
        const { w, h } = size.current;
        const pad = 70;
        const zx = Math.log2(Math.max(1, w - pad * 2) / (Math.max(maxX - minX, 1e-6) * TILE));
        const zy = Math.log2(Math.max(1, h - pad * 2) / (Math.max(maxY - minY, 1e-6) * TILE));
        flyToCam({ x: (minX + maxX) / 2, y: (minY + maxY) / 2, z: clamp(Math.min(zx, zy, maxZoom), MIN_Z, MAX_Z) });
      },
    };
  }, [handleRef, flyToCam]);

  useEffect(() => () => stop(), []);

  /* ── التفاعل: سحب، قرص بإصبعين، عجلة، نقر مزدوج ── */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; mx: number; my: number } | null>(null);

  const zoomAround = (px: number, py: number, nz: number, base = cam.current) => {
    const { w, h } = size.current;
    const z = clamp(nz, MIN_Z, MAX_Z);
    const s0 = TILE * Math.pow(2, base.z), s1 = TILE * Math.pow(2, z);
    const wx = base.x + (px - w / 2) / s0, wy = base.y + (py - h / 2) / s0;
    set({ x: wx - (px - w / 2) / s1, y: wy - (py - h / 2) / s1, z });
  };
  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('[data-marker],[data-ctrl]')) return;
    stop();
    try {
      box.current?.setPointerCapture(e.pointerId);
    } catch {
      /* المؤشر لم يعد نشطاً؛ نكمل دون الالتقاط */
    }
    pointers.current.set(e.pointerId, local(e));
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const c = cam.current;
    const s = TILE * Math.pow(2, c.z);
    if (pointers.current.size === 1) {
      set({ x: c.x - (p.x - prev.x) / s, y: c.y - (p.y - prev.y) / s, z: c.z });
    } else if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      // إزاحة منتصف الإصبعين ثم التكبير حوله
      const panned = { x: c.x - (mx - pinch.current.mx) / s, y: c.y - (my - pinch.current.my) / s, z: c.z };
      zoomAround(mx, my, c.z + Math.log2(d / Math.max(1, pinch.current.d)), panned);
      pinch.current = { d, mx, my };
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stop();
      const p = local(e);
      zoomAround(p.x, p.y, cam.current.z - e.deltaY * 0.0022);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zoomBy = (dz: number) => {
    const c = cam.current;
    flyToCam({ x: c.x, y: c.y, z: clamp(Math.round(c.z + dz), MIN_Z, MAX_Z) });
  };

  /* ── الرسم ── */
  const { w, h } = size.current;
  const c = cam.current;
  const zi = clamp(Math.round(c.z), MIN_Z, MAX_Z);
  const n = Math.pow(2, zi);
  const ts = TILE * Math.pow(2, c.z - zi);
  const ctx = c.x * n, cty = c.y * n;
  const tiles: { key: string; src: string; left: number; top: number }[] = [];
  if (w > 0) {
    const x0 = Math.floor(ctx - w / 2 / ts), x1 = Math.floor(ctx + w / 2 / ts);
    const y0 = Math.max(0, Math.floor(cty - h / 2 / ts)), y1 = Math.min(n - 1, Math.floor(cty + h / 2 / ts));
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const wx = ((tx % n) + n) % n;
        tiles.push({ key: `${zi}/${tx}/${ty}`, src: TILE_URL(zi, wx, ty), left: w / 2 + (tx - ctx) * ts, top: h / 2 + (ty - cty) * ts });
      }
    }
  }
  const scale = TILE * Math.pow(2, c.z);
  const sorted = [...points].sort((a, b) => Number(a.id === selected) - Number(b.id === selected) || b.lat - a.lat);

  return (
    <div
      ref={box}
      className={`qh-map ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={(e) => {
        if ((e.target as Element).closest('[data-marker],[data-ctrl]')) return;
        const p = local(e);
        const base = { ...cam.current };
        const target = clamp(Math.round(base.z) + 1, MIN_Z, MAX_Z);
        const sc0 = TILE * Math.pow(2, base.z), sc1 = TILE * Math.pow(2, target);
        const wx = base.x + (p.x - w / 2) / sc0, wy = base.y + (p.y - h / 2) / sc0;
        flyToCam({ x: wx - (p.x - w / 2) / sc1, y: wy - (p.y - h / 2) / sc1, z: target });
      }}
      role="application"
      aria-label="خريطة بنوك الدم في السودان"
    >
      <div className="qh-map__tiles" aria-hidden>
        {tiles.map((t) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={t.key}
            src={t.src}
            alt=""
            draggable={false}
            decoding="async"
            referrerPolicy="strict-origin-when-cross-origin"
            style={{ left: t.left, top: t.top, width: ts + 0.6, height: ts + 0.6 }}
          />
        ))}
      </div>

      {w > 0 &&
        sorted.map((m) => {
          const p = project(m.lat, m.lng);
          const left = w / 2 + (p.x - c.x) * scale;
          const top = h / 2 + (p.y - c.y) * scale;
          if (left < -40 || left > w + 40 || top < -60 || top > h + 40) return null;
          const on = m.id === selected;
          return (
            <button
              key={m.id}
              type="button"
              data-marker
              onClick={() => onSelect(m.id)}
              className={`qh-map__pin ${on ? 'is-on' : ''}`}
              style={{ left, top }}
              aria-label={m.title}
              aria-pressed={on}
              title={m.title}
            >
              {on && <span className="qh-map__pulse" aria-hidden />}
              <svg viewBox="0 0 32 40" width="32" height="40" aria-hidden>
                <path d="M16 1C16 1 3 16.5 3 26a13 13 0 0 0 26 0C29 16.5 16 1 16 1Z" fill="#C81E3A" stroke="#fff" strokeWidth="2.2" />
                <path d="M13.2 21.5h5.6M16 18.7v5.6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
          );
        })}

      <div className="qh-map__ctrls" data-ctrl>
        <button type="button" onClick={() => zoomBy(1)} aria-label="تكبير">
          <Plus size={18} aria-hidden />
        </button>
        <button type="button" onClick={() => zoomBy(-1)} aria-label="تصغير">
          <Minus size={18} aria-hidden />
        </button>
      </div>
      <p className="qh-map__attr" data-ctrl>
        ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          OpenStreetMap
        </a>
      </p>
    </div>
  );
}
