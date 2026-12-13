/**
 * إطار «حيثما تجد SD تجد المستقبل» — مستوحى من لوحة SD GENESIS نفسها:
 * - نفس الإطار المعدني المتدفق (ذهبي · فضي · أخضر زمردي) والخلفية الفضائية الرقمية.
 * - تاج معدني ثلاثي الأبعاد متصل بمنتصف الحافة العلوية.
 * - دائرة الشعار الأصلي في منتصف الحافة السفلية: نصفها داخل الإطار ونصفها خارجه.
 * - في العبارتين يحل شعار SD الأصلي (مقصوصاً من الملف الأصلي بلا كلمة GENESIS) محل الحرفين.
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
    <section className="sdg-showcase sdg-future" aria-label="حيثما تجد SD تجد المستقبل">
      <div className="sdg-panel sdg-future__panel">
        <span aria-hidden className="sdg-frame-fx" />
        {/* التاج: جزء من الإطار نفسه بنفس التدرج المتحرك */}
        <div aria-hidden className="sdg-future__crown">
          <span className="sdg-future__crown-metal" />
          <span className="sdg-future__crown-bevel" />
          <span className="sdg-future__gem sdg-future__gem--l" />
          <span className="sdg-future__gem sdg-future__gem--c" />
          <span className="sdg-future__gem sdg-future__gem--r" />
          <span className="sdg-future__jewel" />
        </div>

        <div className="sdg-panel__space">
          <span aria-hidden className="sdg-space__layer sdg-space__nebula" />
          <span aria-hidden className="sdg-space__layer sdg-space__stars" />
          <span aria-hidden className="sdg-space__layer sdg-space__digits" />
          <span aria-hidden className="sdg-space__layer sdg-space__grid" />
          <div className="sdg-future__body">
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
          </div>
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
