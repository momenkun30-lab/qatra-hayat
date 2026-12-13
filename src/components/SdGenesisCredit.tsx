'use client';

import { useEffect, useRef, useState } from 'react';
import SdGenesisWave from './SdGenesisWave';

/**
 * هوية SD GENESIS: الشعار الأصلي كما هو (دون إعادة رسم أو تغيير ألوان) + عبارة FROM SD GENESIS.
 * الملف الأصلي في: public/brand/sd-genesis-logo.png (قُصّت الهوامش السوداء فقط وصُغّر الحجم للأداء)
 * إن لم يوجد الملف تظهر العبارة وحدها بدون صورة مكسورة.
 */
type Variant = 'intro' | 'inline' | 'footer';

const SIZES: Record<Variant, { logo: number; text: string; gap: string }> = {
  intro: { logo: 40, text: 'text-[12px] tracking-[0.34em]', gap: 'gap-3' },
  inline: { logo: 32, text: 'text-[11px] tracking-[0.3em]', gap: 'gap-2.5' },
  footer: { logo: 34, text: 'text-[11px] tracking-[0.3em]', gap: 'gap-2.5' },
};

export default function SdGenesisCredit({
  variant = 'inline',
  tone = 'dark',
  className = '',
}: {
  variant?: Variant;
  /** dark: نص داكن على خلفية فاتحة · light: نص فاتح على خلفية داكنة */
  tone?: 'dark' | 'light';
  className?: string;
}) {
  const [logo, setLogo] = useState<'loading' | 'ok' | 'missing'>('loading');
  const imgRef = useRef<HTMLImageElement>(null);

  // إذا اكتمل تحميل الصورة قبل تفعيل React فلن يصل onLoad؛ نتحقق من حالتها مباشرة
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete) setLogo(img.naturalWidth > 0 ? 'ok' : 'missing');
  }, []);
  const s = SIZES[variant];
  const plate = variant === 'intro' ? 'rounded-full bg-white/90 px-5 py-2.5 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md' : '';

  return (
    <span className={`inline-flex items-center ${s.gap} ${plate} ${className}`} dir="ltr">
      {logo !== 'missing' && (
        // الشعار الأصلي بنسبه الأصلية: نحدد الارتفاع فقط
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src="/brand/sd-genesis-logo.png"
          alt="SD GENESIS"
          height={s.logo}
          // خلفية الشعار الأصلية سوداء: نضعه على لوح أسود بنفس اللون حتى تندمج الحواف على الخلفيات الفاتحة
          style={{
            height: s.logo,
            width: 'auto',
            display: logo === 'ok' ? 'block' : 'none',
            backgroundColor: '#000',
            borderRadius: 8,
            boxShadow: '0 4px 14px -6px rgba(0,0,0,0.45)',
          }}
          onLoad={() => setLogo('ok')}
          onError={() => setLogo('missing')}
          decoding="async"
        />
      )}
      {/* نفس الحجم والسماكة والتباعد السابقة؛ التدرج الموجي يحل محل اللون الواحد */}
      <SdGenesisWave
        className={`font-semibold ${s.text}`}
        palette={tone === 'light' && variant !== 'intro' ? 'bright' : 'deep'}
      />
    </span>
  );
}
