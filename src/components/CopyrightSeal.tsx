'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * ختم الحماية بجانب «جميع حقوق الملكية محفوظة»:
 * عند وصول الزائر إليه أول مرة يقترب الدرع من الصفحة، يضغط عليها كختم رسمي،
 * يترك أثراً دائرياً كالحبر، ثم يستقر في مكانه. مرة واحدة فقط لكل زيارة للصفحة.
 */
export default function CopyrightSeal() {
  const ref = useRef<HTMLSpanElement>(null);
  const [stamped, setStamped] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      setStamped(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStamped(true);
          io.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className="sdg-seal-stamp" data-stamped={stamped} role="img" aria-label="ختم حماية حقوق الملكية">
      <span aria-hidden className="sdg-seal-stamp__ink" />
      <svg viewBox="0 0 48 56" width="40" height="46" aria-hidden className="sdg-seal-stamp__shield">
        <defs>
          <linearGradient id="sdg-shield-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff1b8" />
            <stop offset="0.35" stopColor="#fcd350" />
            <stop offset="0.6" stopColor="#e2a31f" />
            <stop offset="1" stopColor="#8a5a06" />
          </linearGradient>
          <linearGradient id="sdg-shield-in" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f9e38" />
            <stop offset="1" stopColor="#0d5a20" />
          </linearGradient>
        </defs>
        <path d="M24 2 44 9v17c0 13.5-8.6 23.6-20 28C12.6 49.6 4 39.5 4 26V9L24 2Z" fill="url(#sdg-shield-g)" />
        <path d="M24 7.5 39.5 13v13c0 10.6-6.6 18.7-15.5 22.4C15.1 44.7 8.5 36.6 8.5 26V13L24 7.5Z" fill="url(#sdg-shield-in)" />
        <path d="m16.5 27.5 5.2 5.2 10.8-11" fill="none" stroke="#f9f5eb" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M24 7.5 39.5 13v6C33 16 26 15.5 8.5 19v-6L24 7.5Z" fill="#fff" opacity="0.16" />
      </svg>
    </span>
  );
}
