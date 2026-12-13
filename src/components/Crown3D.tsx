'use client';

import { useId, useRef, type PointerEvent } from 'react';

/**
 * تاج معدني ثلاثي الأبعاد بألوان الهوية (ذهبي · فضي · أخضر زمردي).
 * مبني من ثلاث طبقات على أعماق مختلفة (الرؤوس الخلفية · الجسم · الجواهر)، فيظهر عمق حقيقي عند دورانه.
 * - يتمايل ببطء وحده.
 * - في وسط الحزام ميدالية بشعار SD الأصلي (/brand/sd-mark.png).
 * - على الكمبيوتر يميل نحو المؤشر، وعلى الهاتف يدور دورة كاملة عند لمسه.
 * كل الحركة transform فقط (يحرّكها معالج الرسوميات دون إعادة رسم)، وتتوقف مع «تقليل الحركة».
 */

const VB = '0 0 240 150';
/* الحافة العلوية للحزام منحنية للأسفل في الوسط: نرى التاج من أعلى قليلاً */
const FRONT =
  'M18 96 L24 52 Q36 70 46 84 Q58 58 70 34 Q83 60 95 78 Q108 46 120 18 Q132 46 145 78 Q157 60 170 34 Q182 58 194 84 Q204 70 216 52 L222 96 Q120 113 18 96 Z';
const BACK = 'M30 97 L46 60 L70 90 L95 48 L120 88 L145 48 L170 90 L194 60 L210 97 Z';
const BAND = 'M18 96 Q120 113 222 96 L222 121 Q120 141 18 121 Z';
const TIPS: [number, number, number][] = [
  [24, 52, 6.5],
  [70, 34, 7],
  [170, 34, 7],
  [216, 52, 6.5],
];

export default function Crown3D({ className = '' }: { className?: string }) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `cr${raw}${n}`;
  const url = (n: string) => `url(#${id(n)})`;
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(x * 36).toFixed(1)}deg`);
    el.style.setProperty('--rx', `${(-y * 22).toFixed(1)}deg`);
    el.dataset.tilt = 'on';
  };
  const onLeave = () => {
    const el = ref.current;
    if (el) delete el.dataset.tilt;
  };
  const onTap = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse') return;
    const el = ref.current;
    if (!el || el.dataset.spin) return;
    el.dataset.spin = 'on';
    window.setTimeout(() => {
      if (ref.current) delete ref.current.dataset.spin;
    }, 1200);
  };

  return (
    <div
      ref={ref}
      aria-hidden
      className={`qh-crown3d ${className}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onPointerDown={onTap}
    >
      <span className="qh-crown3d__shadow" />
      <div className="qh-crown3d__obj">
        <svg viewBox={VB} className="qh-crown3d__layer qh-crown3d__layer--back">
          <defs>
            <linearGradient id={id('in')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a86d07" />
              <stop offset="1" stopColor="#3d2602" />
            </linearGradient>
          </defs>
          <path d={BACK} fill={url('in')} />
        </svg>

        <svg viewBox={VB} className="qh-crown3d__layer qh-crown3d__layer--body">
          <defs>
            {/* معدن ذهبي: لمعة عليا ثم ظل سفلي */}
            <linearGradient id={id('gold')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff6cc" />
              <stop offset="0.28" stopColor="#fcd350" />
              <stop offset="0.62" stopColor="#e2a31f" />
              <stop offset="1" stopColor="#8a5a06" />
            </linearGradient>
            {/* تظليل أسطواني: الأطراف أغمق والوسط أفتح */}
            <linearGradient id={id('cyl')} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#000" stopOpacity="0.45" />
              <stop offset="0.22" stopColor="#000" stopOpacity="0.05" />
              <stop offset="0.45" stopColor="#fff" stopOpacity="0.22" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.82" stopColor="#000" stopOpacity="0.08" />
              <stop offset="1" stopColor="#000" stopOpacity="0.5" />
            </linearGradient>
            {/* الحزام: فضي يتوسطه شريط زمردي رفيع */}
            <linearGradient id={id('band')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.3" stopColor="#e9e6e3" />
              <stop offset="0.62" stopColor="#b6b1b5" />
              <stop offset="1" stopColor="#6f6a6c" />
            </linearGradient>
          </defs>
          <path d={FRONT} fill={url('gold')} />
          <path d={FRONT} fill={url('cyl')} />
          <path d={BAND} fill={url('band')} />
          <path d={BAND} fill={url('cyl')} />
          {/* حواف الحزام وشريطه الأخضر */}
          <path d="M18 96 Q120 113 222 96" fill="none" stroke="#fff8dc" strokeOpacity="0.9" strokeWidth="1.6" />
          <path d="M22 108.5 Q120 127 218 108.5" fill="none" stroke="#189231" strokeWidth="2.4" strokeOpacity="0.85" />
          <path d="M18 121 Q120 141 222 121" fill="none" stroke="#4a4547" strokeOpacity="0.8" strokeWidth="1.4" />
          {/* لمعة على حافة الرؤوس */}
          <path
            d="M24 52 Q36 70 46 84 M70 34 Q83 60 95 78 M120 18 Q132 46 145 78 M170 34 Q182 58 194 84"
            fill="none"
            stroke="#fffbe8"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>

        <svg viewBox={VB} className="qh-crown3d__layer qh-crown3d__layer--gems">
          <defs>
            <radialGradient id={id('pearl')} cx="0.35" cy="0.3" r="0.75">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.35" stopColor="#fff1b8" />
              <stop offset="0.75" stopColor="#e2a31f" />
              <stop offset="1" stopColor="#7a4d05" />
            </radialGradient>
            <radialGradient id={id('em')} cx="0.35" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.25" stopColor="#c4f2cc" />
              <stop offset="0.6" stopColor="#42c254" />
              <stop offset="1" stopColor="#0b4a1b" />
            </radialGradient>
            <linearGradient id={id('dia')} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.5" stopColor="#d3d1d0" />
              <stop offset="1" stopColor="#6f6a6c" />
            </linearGradient>
          </defs>
          {TIPS.map(([x, y, r]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={url('pearl')} />
          ))}
          {/* الرأس الأوسط: زمردة كبيرة */}
          <circle cx="120" cy="16" r="9.5" fill={url('em')} />
          <circle cx="116.5" cy="12.5" r="2.6" fill="#fff" fillOpacity="0.9" />
          {/* ميدالية شعار SD الأصلي في وسط الحزام: قرص داكن بحافة ذهبية وزمردية */}
          <clipPath id={id('sd')}>
            <circle cx="120" cy="116" r="16.6" />
          </clipPath>
          <circle cx="120" cy="116" r="20" fill={url('pearl')} />
          <circle cx="120" cy="116" r="18.1" fill="#189231" />
          <circle cx="120" cy="116" r="16.6" fill="#050507" />
          <image
            href="/brand/sd-mark.png"
            x="101.5"
            y="107.7"
            width="37"
            height="16.6"
            preserveAspectRatio="xMidYMid meet"
            clipPath={url('sd')}
          />
          <path d="M106 105 A16 16 0 0 1 130 103" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
          {/* جواهر الحزام الجانبية */}
          <path d="M72 104 L80 112 L72 120 L64 112 Z" fill={url('dia')} stroke="#fcd350" strokeWidth="1.3" />
          <path d="M168 104 L176 112 L168 120 L160 112 Z" fill={url('dia')} stroke="#fcd350" strokeWidth="1.3" />
          <circle cx="40" cy="109" r="3.2" fill={url('pearl')} />
          <circle cx="200" cy="109" r="3.2" fill={url('pearl')} />
        </svg>
      </div>
    </div>
  );
}
