import type { CSSProperties } from 'react';

/**
 * عبارة FROM SD GENESIS بتدرج موجي معدني: الذهبي والفضي والأخضر الزمردي تتبادل مواقعها
 * بين الحروف باستمرار، وكل حرف يتأخر قليلاً عن الذي قبله فتمر الموجة من اليسار إلى اليمين.
 * لا يغيّر الخط أو حجمه أو سماكته (يرثها من العنصر الأب)؛ التأثير لوني فقط.
 * palette: bright للخلفيات الداكنة · deep (درجات أعمق من نفس الشعار) للخلفيات الفاتحة حفاظاً على وضوح القراءة.
 */
const TEXT = 'FROM SD GENESIS';

export default function SdGenesisWave({
  className = '',
  palette = 'bright',
}: {
  className?: string;
  palette?: 'bright' | 'deep';
}) {
  return (
    <span className={`sdg-wave sdg-wave--${palette} ${className}`}>
      <span className="sr-only">{TEXT}</span>
      <span aria-hidden>
        {Array.from(TEXT).map((ch, i) =>
          ch === ' ' ? (
            <span key={i}>{' '}</span>
          ) : (
            <span key={i} className="sdg-wave__ch" style={{ '--i': i } as CSSProperties}>
              {ch}
            </span>
          ),
        )}
      </span>
    </span>
  );
}
