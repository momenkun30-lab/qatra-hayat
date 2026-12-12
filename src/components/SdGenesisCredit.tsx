'use client';

import { useState } from 'react';

/**
 * هوية SD GENESIS: الشعار الأصلي كما هو (دون إعادة رسم أو تغيير ألوان) + عبارة FROM SD GENESIS.
 * ضع ملف الشعار الأصلي في: public/brand/sd-genesis-logo.png
 * إن لم يوجد الملف تظهر العبارة وحدها بدون صورة مكسورة.
 */
type Variant = 'intro' | 'inline' | 'footer';

const SIZES: Record<Variant, { logo: number; text: string; gap: string }> = {
  intro: { logo: 34, text: 'text-[12px] tracking-[0.34em]', gap: 'gap-3' },
  inline: { logo: 24, text: 'text-[11px] tracking-[0.3em]', gap: 'gap-2.5' },
  footer: { logo: 28, text: 'text-[11px] tracking-[0.3em]', gap: 'gap-2.5' },
};

export default function SdGenesisCredit({ variant = 'inline', className = '' }: { variant?: Variant; className?: string }) {
  const [logo, setLogo] = useState<'loading' | 'ok' | 'missing'>('loading');
  const s = SIZES[variant];
  const plate = variant === 'intro' ? 'rounded-full bg-white/90 px-5 py-2.5 shadow-[0_10px_40px_-12px_rgba(0,0,0,0.6)] backdrop-blur-md' : '';

  return (
    <span className={`inline-flex items-center ${s.gap} ${plate} ${className}`} dir="ltr">
      {logo !== 'missing' && (
        // الشعار الأصلي بنسبه الأصلية: نحدد الارتفاع فقط
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/brand/sd-genesis-logo.png"
          alt="SD GENESIS"
          height={s.logo}
          style={{ height: s.logo, width: 'auto', display: logo === 'ok' ? 'block' : 'none' }}
          onLoad={() => setLogo('ok')}
          onError={() => setLogo('missing')}
          decoding="async"
        />
      )}
      <span className={`font-semibold text-ink ${s.text}`}>FROM SD GENESIS</span>
    </span>
  );
}
