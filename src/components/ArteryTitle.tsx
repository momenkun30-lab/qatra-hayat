/**
 * عنوان «قطرة حياة» كشريان نابض: دم يتدفق داخل الحروف، تظليل أنبوبي ثلاثي الأبعاد،
 * نبضة قلب (انقباض مزدوج)، وشريان أسفل العنوان تجري فيه الخلايا مع موجة النبض.
 * النص نفسه يبقى نصاً حقيقياً مقروءاً (لمحركات البحث وقارئات الشاشة).
 */
const PATH = 'M4 26 C 70 6, 130 46, 200 26 S 330 6, 400 26 S 530 46, 596 26';

export default function ArteryTitle() {
  return (
    <div className="qh-artery">
      <span aria-hidden className="qh-artery__glow" />
      <h1 className="qh-artery__beat">
        <span className="qh-artery__text">قطرة حياة</span>
      </h1>
      <svg className="qh-artery__vessel" viewBox="0 0 600 52" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="qh-vessel-g" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#C81E3A" />
            <stop offset="1" stopColor="#5C0614" />
          </linearGradient>
        </defs>
        <path d={PATH} pathLength={1000} className="qh-artery__wall" stroke="url(#qh-vessel-g)" />
        <path d={PATH} pathLength={1000} className="qh-artery__cells" />
        <path d={PATH} pathLength={1000} className="qh-artery__shine" />
        <path d={PATH} pathLength={1000} className="qh-artery__pulse" />
      </svg>
    </div>
  );
}
