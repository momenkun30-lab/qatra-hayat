import SdgCrownFrame from './SdgCrownFrame';

/**
 * إطار «حيثما تجد SD تجد المستقبل» داخل إطار SD GENESIS المزخرف (SdgCrownFrame):
 * تاج ثلاثي الأبعاد أعلاه ودائرة الشعار أسفله.
 * في العبارتين يحل شعار SD الأصلي (مقصوصاً من الملف الأصلي بلا كلمة GENESIS) محل الحرفين.
 */
function SdMark() {
  return (
    <span className="sdg-future__mark">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/sd-mark.png" alt="SD" width={313} height={140} loading="lazy" decoding="async" />
    </span>
  );
}

export default function SdGenesisFuture() {
  return (
    <SdgCrownFrame label="حيثما تجد SD تجد المستقبل">
      <p className="sdg-future__ar">
        <span className="sdg-future__words">حيثما تجد</span> <SdMark /> <span className="sdg-future__words">تجد المستقبل</span>
      </p>
      <p className="sdg-future__en" dir="ltr" lang="en">
        <span className="sdg-future__words">Wherever You Find</span>{' '}
        {/* الفاصلة ملتصقة بالشعار كما في الجملة الأصلية */}
        <span className="sdg-future__tight">
          <SdMark />
          <span className="sdg-future__words">,</span>
        </span>{' '}
        <span className="sdg-future__words">You Find the Future</span>
      </p>
    </SdgCrownFrame>
  );
}
