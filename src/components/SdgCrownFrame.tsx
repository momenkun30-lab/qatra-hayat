import type { ReactNode } from 'react';
import Crown3D from './Crown3D';

/**
 * إطار SD GENESIS المزخرف (مشترك): إطار معدني متدفق (ذهبي · فضي · أخضر زمردي)،
 * خلفية فضائية رقمية، تاج ثلاثي الأبعاد على منتصف الحافة العلوية،
 * ودائرة شعار SD GENESIS الأصلي على منتصف الحافة السفلية (نصفها داخل الإطار ونصفها خارجه).
 * يستخدمه إطار «حيثما تجد SD تجد المستقبل» وقالب «تطوير شركة أس دي جينيسس».
 */
export default function SdgCrownFrame({
  label,
  className = '',
  bodyClassName = '',
  children,
}: {
  label: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  return (
    <section className={`sdg-showcase sdg-future ${className}`} aria-label={label}>
      <div className="sdg-panel sdg-future__panel">
        <span aria-hidden className="sdg-frame-fx" />
        <Crown3D className="sdg-future__crown3d" />

        <div className="sdg-panel__space">
          <span aria-hidden className="sdg-space__layer sdg-space__nebula" />
          <span aria-hidden className="sdg-space__layer sdg-space__stars" />
          <span aria-hidden className="sdg-space__layer sdg-space__digits" />
          <span aria-hidden className="sdg-space__layer sdg-space__grid" />
          <div className={`sdg-future__body ${bodyClassName}`}>{children}</div>
        </div>

        <div className="sdg-seal">
          <span className="qh-orb">
            <span aria-hidden className="qh-orb__halo" />
            <span aria-hidden className="qh-orb__ring qh-orb__ring--outer" />
            <span aria-hidden className="qh-orb__ring qh-orb__ring--tilt-a" />
            <span aria-hidden className="qh-orb__ring qh-orb__ring--tilt-b" />
            <span aria-hidden className="qh-orb__sheen" />
            <span className="qh-orb__core">
              {/* شعار SD GENESIS الأصلي كما هو */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/sd-genesis-orb.png" alt="SD GENESIS" width={192} height={192} loading="lazy" decoding="async" />
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}
