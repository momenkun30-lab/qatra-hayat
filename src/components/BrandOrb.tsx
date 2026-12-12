import Link from 'next/link';

/**
 * الدائرة المركزية في الشريط العلوي: شعار SD GENESIS الأصلي (دون إعادة رسم أو تغيير ألوان؛
 * قُصّ فقط ليتوسط الدائرة على خلفيته السوداء الأصلية)، تحيط به حلقات معدنية
 * (ذهبي/فضي/أخضر) تدور بنعومة في ثلاثة أبعاد مع لمعة ضوئية.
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/sd-genesis-orb.png" alt="SD GENESIS" width={192} height={192} decoding="async" />
      </span>
    </Link>
  );
}
