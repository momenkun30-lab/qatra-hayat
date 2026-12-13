import SdGenesisWave from './SdGenesisWave';
import ExpandableAbout from './ExpandableAbout';
import Crown3D from './Crown3D';

/**
 * لوحة SD GENESIS التعريفية:
 * - تاج علوي متصل بالإطار يحمل FROM SD GENESIS بالحجم الكبير (موجة لونية من اليسار إلى اليمين).
 * - إطار معدني سميك تتدفق فيه ألوان الهوية (ذهبي/فضي/أخضر زمردي) حول اللوحة كاملة.
 * - خلفية فضائية رقمية ثابتة داخل الإطار (نجوم، غبار كوني، أرقام ثنائية خافتة).
 * - شعار SD GENESIS الأصلي في دائرة بمنتصف الحافة السفلية: نصفها داخل الإطار ونصفها خارجه.
 * النص التعريفي يبقى حرفياً كما هو، مع زر «إظهار المزيد».
 */
export default function SdGenesisShowcase({ lead, rest }: { lead: string; rest: string[] }) {
  return (
    <div className="sdg-showcase sdg-showcase--crowned">
      <div className="sdg-panel">
        <span aria-hidden className="sdg-frame-fx" />
        {/* تاج ثلاثي الأبعاد يجلس فوق لوحة FROM SD GENESIS */}
        <Crown3D className="sdg-showcase__crown3d" />
        <div className="sdg-crown">
          <span aria-hidden className="sdg-crown__edge" />
          <span aria-hidden className="sdg-crown__fill" />
          <p className="sdg-crown__text">
            <SdGenesisWave palette="bright" />
          </p>
        </div>

        <div className="sdg-panel__space">
          <span aria-hidden className="sdg-space__layer sdg-space__nebula" />
          <span aria-hidden className="sdg-space__layer sdg-space__stars" />
          <span aria-hidden className="sdg-space__layer sdg-space__digits" />
          <span aria-hidden className="sdg-space__layer sdg-space__grid" />
          <div className="sdg-panel__body">
            <ExpandableAbout lead={lead} rest={rest} variant="space" />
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
              {/* نفس شعار SD GENESIS الأصلي المستخدم في أعلى الموقع */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/sd-genesis-orb.png" alt="SD GENESIS" width={192} height={192} loading="lazy" decoding="async" />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
}
