/**
 * عبارة FROM SD GENESIS بتدرج معدني متصل يعبر العبارة كاملة:
 * يصل الذهبي أولاً إلى بداية FROM، يتبعه الفضي ثم الأخضر الزمردي، وتستمر الموجة إلى SD ثم GENESIS
 * وتتكرر بلا توقف، مع لمعة ضوئية تعبر الحروف. الخط وحجمه وسماكته تُورث من العنصر الأب.
 * palette: bright للخلفيات الداكنة · deep (درجات أعمق من ألوان الشعار نفسها) للخلفيات الفاتحة.
 * direction: ltr = من اليسار إلى اليمين (الافتراضي) · rtl = من اليمين إلى اليسار.
 */
export default function SdGenesisWave({
  className = '',
  palette = 'bright',
  direction = 'ltr',
}: {
  className?: string;
  palette?: 'bright' | 'deep';
  direction?: 'ltr' | 'rtl';
}) {
  return (
    <span dir="ltr" className={`sdg-wave sdg-wave--${palette} ${direction === 'rtl' ? 'sdg-wave--rtl' : ''} ${className}`}>
      FROM SD GENESIS
    </span>
  );
}
