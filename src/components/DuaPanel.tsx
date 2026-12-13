import { DUA_TEXT } from '@/lib/content';

/** زخرفة نجمية ثمانية هادئة (خطوط ذهبية رفيعة) */
function Star({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
        <rect x="11" y="11" width="26" height="26" />
        <rect x="11" y="11" width="26" height="26" transform="rotate(45 24 24)" />
        <circle cx="24" cy="24" r="5.5" />
      </g>
    </svg>
  );
}

/**
 * قسم الدعاء: لوحة مستقلة بإطار معدني محفور (ذهبي · فضي · أخضر زمردي)،
 * خلفية ليلية هادئة وإضاءة خفيفة من الأعلى، والنص كاملاً كما أرسله صاحب المشروع.
 */
export default function DuaPanel() {
  return (
    <section className="qh-dua" aria-labelledby="qh-dua-title">
      <div className="qh-dua__frame">
        <div className="qh-dua__inner">
          <span aria-hidden className="qh-dua__corner qh-dua__corner--ts" />
          <span aria-hidden className="qh-dua__corner qh-dua__corner--te" />
          <span aria-hidden className="qh-dua__corner qh-dua__corner--bs" />
          <span aria-hidden className="qh-dua__corner qh-dua__corner--be" />

          <div className="qh-dua__head">
            <span aria-hidden className="qh-dua__rule" />
            <Star className="qh-dua__star" />
            <span aria-hidden className="qh-dua__rule" />
          </div>
          <h2 id="qh-dua-title" className="qh-dua__title">
            دعاء
          </h2>

          <p className="qh-dua__text">{DUA_TEXT}</p>

          <div className="qh-dua__foot" aria-hidden>
            <span className="qh-dua__rule" />
            <span className="qh-dua__dot" />
            <span className="qh-dua__rule" />
          </div>
        </div>
      </div>
    </section>
  );
}
