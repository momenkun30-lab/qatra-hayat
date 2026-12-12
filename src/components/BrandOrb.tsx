import Link from 'next/link';
import DropMark from './DropMark';

/**
 * الدائرة المركزية في الشريط العلوي: شعار قطرة حياة الأصلي وحده،
 * تحيط به حلقات معدنية (ذهبي/فضي/أخضر) تدور بنعومة في ثلاثة أبعاد مع لمعة ضوئية.
 * كل الحركة transform/opacity فقط (على كرت الشاشة) لأداء ثابت على الجوال.
 */
export default function BrandOrb() {
  return (
    <Link href="/" className="qh-orb" aria-label="قطرة حياة — الرئيسية">
      <span aria-hidden className="qh-orb__halo" />
      <span aria-hidden className="qh-orb__ring qh-orb__ring--outer" />
      <span aria-hidden className="qh-orb__ring qh-orb__ring--tilt-a" />
      <span aria-hidden className="qh-orb__ring qh-orb__ring--tilt-b" />
      <span aria-hidden className="qh-orb__sheen" />
      <span className="qh-orb__core">
        <DropMark size={24} label="قطرة حياة" />
      </span>
    </Link>
  );
}
