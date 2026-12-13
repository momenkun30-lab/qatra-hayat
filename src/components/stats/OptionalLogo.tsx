'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * شعار أصلي من مجلد public بنسبه الأصلية (نحدد الارتفاع فقط).
 * إن لم يوجد الملف بعد لا تظهر صورة مكسورة؛ يبقى الاسم وحده.
 */
export default function OptionalLogo({ src, alt, height, className = '' }: { src: string; alt: string; height: number; className?: string }) {
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const img = ref.current;
    if (img?.complete) setState(img.naturalWidth > 0 ? 'ok' : 'missing');
  }, []);
  if (state === 'missing') return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={src}
      alt={alt}
      height={height}
      style={{ height, width: 'auto', display: state === 'ok' ? 'block' : 'none' }}
      className={className}
      onLoad={() => setState('ok')}
      onError={() => setState('missing')}
      decoding="async"
      loading="lazy"
    />
  );
}
