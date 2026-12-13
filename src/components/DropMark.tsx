const DROP =
  'M32 3C32 3 7 33 7 51.5C7 65.6 18.2 77 32 77C45.8 77 57 65.6 57 51.5C57 33 32 3 32 3Z';

type Props = {
  size?: number;
  className?: string;
  /** تحريك الشمس داخل القطرة */
  sunClassName?: string;
  label?: string;
};

/** شعار قطرة حياة: قطرة يشرق داخلها يوم جديد */
export default function DropMark({ size = 40, className, sunClassName, label = 'قطرة حياة' }: Props) {
  return (
    <svg
      width={size}
      height={(size * 80) / 64}
      viewBox="0 0 64 80"
      role="img"
      aria-label={label}
      className={`qh-drop ${className ?? ''}`}
    >
      <defs>
        <radialGradient id="qh-drop-g" cx="38%" cy="34%" r="78%">
          <stop offset="0" stopColor="#FF5A69" />
          <stop offset="0.55" stopColor="#C81E3A" />
          <stop offset="1" stopColor="#8A1027" />
        </radialGradient>
        <linearGradient id="qh-sea-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A3162F" />
          <stop offset="1" stopColor="#7C0E23" />
        </linearGradient>
        <clipPath id="qh-drop-c">
          <path d={DROP} />
        </clipPath>
      </defs>
      {/* نبضة قلب هادئة: الشكل والألوان كما هي، يتغير الحجم قليلاً ثم يعود */}
      <g className="qh-drop-beat">
      <path d={DROP} fill="url(#qh-drop-g)" />
      <g clipPath="url(#qh-drop-c)">
        <circle className={sunClassName} cx="32" cy="60" r="9.5" fill="#FFF4F2" />
        <rect x="0" y="60" width="64" height="22" fill="url(#qh-sea-g)" />
        <rect x="10" y="59.3" width="44" height="1.4" rx="0.7" fill="#FFE3E1" opacity="0.9" />
      </g>
      <ellipse cx="21.5" cy="38" rx="4.2" ry="10" fill="#fff" opacity="0.32" transform="rotate(24 21.5 38)" />
      </g>
    </svg>
  );
}
