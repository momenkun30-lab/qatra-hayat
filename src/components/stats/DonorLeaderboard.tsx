import Link from 'next/link';
import { Crown, Droplet, Info, Medal } from 'lucide-react';
import type { LeaderRow } from '@/lib/stats';

/** شعار AL RED LINE الأصلي كما هو (بدون إعادة رسم أو تعديل) */
const AL_RED_LINE_LOGO = '/brand/al-red-line-logo.png';
const HIDDEN_NAME = 'متبرع فضّل إخفاء اسمه';

function donationsLabel(n: number): string {
  if (n === 1) return 'تبرع واحد';
  if (n === 2) return 'تبرعان';
  if (n >= 3 && n <= 10) return `${n} تبرعات`;
  return `${n} تبرعاً`;
}

const PODIUM = [
  { tone: 'gold', label: 'المركز الأول', Icon: Crown },
  { tone: 'silver', label: 'المركز الثاني', Icon: Medal },
  { tone: 'emerald', label: 'المركز الثالث', Icon: Medal },
] as const;

/** جدول AL RED LINE: أكثر 10 متبرعين عبر منصة قطرة حياة (تبرعات مؤكدة فقط) */
export default function DonorLeaderboard({ rows }: { rows: LeaderRow[] | null }) {
  const top = rows?.slice(0, 3) ?? [];
  const rest = rows?.slice(3) ?? [];

  return (
    <div className="sdg-board sdg-board--sealed" id="leaderboard">
      <span aria-hidden className="sdg-frame-fx" />
      {/* دائرة الشعار بنفس تصميم دائرة SD GENESIS: في منتصف الحافة العلوية، نصفها داخل الإطار ونصفها خارجه */}
      <div className="sdg-seal sdg-seal--top sdg-seal--alr">
        <span className="qh-orb">
          <span aria-hidden className="qh-orb__halo" />
          <span aria-hidden className="qh-orb__ring qh-orb__ring--outer" />
          <span aria-hidden className="qh-orb__ring qh-orb__ring--tilt-a" />
          <span aria-hidden className="qh-orb__ring qh-orb__ring--tilt-b" />
          <span aria-hidden className="qh-orb__sheen" />
          <span className="qh-orb__core">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={AL_RED_LINE_LOGO} alt="AL RED LINE" width={192} height={192} loading="lazy" decoding="async" />
          </span>
        </span>
      </div>

      <div className="sdg-board__inner">
        <header className="sdg-board__head">
          <div className="sdg-board__brand" dir="ltr">
            <span className="sdg-board__brandname">AL RED LINE</span>
          </div>
          <h2 className="sdg-board__title">أكثر 10 أشخاص تبرعاً بالدم عبر منصة قطرة حياة</h2>
        </header>

        {rows === null && <p className="sdg-board__empty">تعذّر تحميل الترتيب الآن. حاول تحديث الصفحة بعد قليل.</p>}

        {rows !== null && rows.length === 0 && (
          <div className="sdg-board__empty">
            <Droplet aria-hidden className="mx-auto mb-3 text-[#fcd350]" size={34} />
            <p className="text-[18px] font-bold text-white">لم تُسجَّل تبرعات مؤكدة بعد</p>
            <p className="mt-2">بعد كل تبرع، سجّله من ملفك. وبعد تأكيده يظهر ترتيبك هنا. كن أول اسم في هذه اللوحة.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/login?next=/register" className="sdg-btn sdg-btn--gold">سجّل كمتبرع</Link>
              <Link href="/profile" className="sdg-btn">سجّل تبرعك</Link>
            </div>
          </div>
        )}

        {top.length > 0 && (
          <ol className="sdg-podium" aria-label="المراكز الأولى">
            {top.map((r, i) => {
              const p = PODIUM[i];
              return (
                <li key={r.rank} className={`sdg-podium__card sdg-podium__card--${p.tone}`} style={{ ['--d' as string]: `${i * 90}ms` }}>
                  <span className={`sdg-rank sdg-rank--${p.tone}`} aria-label={p.label}>
                    <p.Icon size={18} aria-hidden />
                    <b>{r.rank}</b>
                  </span>
                  <span className={`sdg-podium__name ${r.name ? '' : 'sdg-podium__name--hidden'}`}>{r.name ?? HIDDEN_NAME}</span>
                  {r.bloodType && <span className="sdg-chip ltr">{r.bloodType}</span>}
                  <span className="sdg-podium__count">
                    <b>{r.count}</b>
                    <small>{donationsLabel(r.count).replace(/^\d+\s/, '')}</small>
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        {rest.length > 0 && (
          <ol className="sdg-ranks" start={4} aria-label="المراكز من الرابع إلى العاشر">
            {rest.map((r, i) => (
              <li key={r.rank} className="sdg-ranks__row" style={{ ['--d' as string]: `${300 + i * 60}ms` }}>
                <span className="sdg-ranks__num">{r.rank}</span>
                <span className={`sdg-ranks__name ${r.name ? '' : 'sdg-ranks__name--hidden'}`}>
                  {r.name ?? HIDDEN_NAME}
                  {r.bloodType && <span className="sdg-chip sdg-chip--sm ltr">{r.bloodType}</span>}
                </span>
                <span className="sdg-ranks__count">
                  <Droplet size={14} aria-hidden />
                  {donationsLabel(r.count)}
                </span>
              </li>
            ))}
          </ol>
        )}

        <details className="sdg-howto">
          <summary>
            <Info size={16} aria-hidden />
            كيف نحسب الترتيب؟
          </summary>
          <p>
            يُحتسب فقط التبرع الذي سجّله المتبرع من ملفه وأكّدته إدارة المنصة؛ التبرعات غير المؤكدة أو المرفوضة لا تدخل الترتيب.
            يظهر الاسم (الاسم الأول والحرف الأول من العائلة) فقط لمن وافق على ذلك من إعدادات ملفه، وعند تساوي العدد يتقدم من وصل إليه أولاً.
          </p>
        </details>
      </div>
    </div>
  );
}
