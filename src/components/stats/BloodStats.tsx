import Link from 'next/link';
import { ArrowLeft, Droplet, Users } from 'lucide-react';
import type { BloodStat } from '@/lib/stats';

/** وصف يرافق الرقم الكبير (الرقم نفسه يُعرض منفصلاً) */
function donorsLabel(n: number): string {
  if (n === 2) return 'متبرعان';
  if (n >= 3 && n <= 10) return 'متبرعين';
  if (n > 10) return 'متبرعاً';
  return 'متبرع';
}

/** إحصائيات فصائل الدم: العدد الفعلي للمتبرعين المسجلين لكل فصيلة، وكل بطاقة تفتح البحث بتلك الفصيلة */
export default function BloodStats({ data }: { data: { total: number; types: BloodStat[] } | null }) {
  const max = data ? Math.max(1, ...data.types.map((t) => t.count)) : 1;
  return (
    <div className="sdg-board sdg-board--stats">
      <span aria-hidden className="sdg-frame-fx" />
      <div className="sdg-board__inner">
        <header className="sdg-board__head">
          <h2 className="sdg-board__title">المتبرعون حسب فصيلة الدم</h2>
          {data && (
            <p className="sdg-total">
              <Users size={16} aria-hidden />
              إجمالي المتبرعين المسجلين: <b>{data.total}</b>
            </p>
          )}
        </header>

        {data === null ? (
          <p className="sdg-board__empty">تعذّر تحميل الإحصائيات الآن. حاول تحديث الصفحة بعد قليل.</p>
        ) : (
          <ul className="sdg-types">
            {data.types.map((t, i) => {
              const share = data.total ? Math.round((t.count / data.total) * 100) : 0;
              return (
                <li key={t.type} style={{ ['--d' as string]: `${i * 50}ms` }}>
                  <Link href={`/search?type=${encodeURIComponent(t.type)}`} className="sdg-type" aria-label={`فصيلة ${t.type}: ${t.count} — ابحث عن متبرعين`}>
                    <span className="sdg-type__top">
                      <span className="sdg-type__drop">
                        <Droplet size={18} aria-hidden />
                      </span>
                      <span className="sdg-type__code ltr">{t.type}</span>
                    </span>
                    <span className="sdg-type__count">{t.count}</span>
                    <span className="sdg-type__label">{donorsLabel(t.count)}</span>
                    <span className="sdg-type__bar" aria-hidden>
                      <span style={{ width: `${(t.count / max) * 100}%` }} />
                    </span>
                    <span className="sdg-type__foot">
                      <span>{share}%</span>
                      <span className="sdg-type__go">
                        ابحث
                        <ArrowLeft size={14} aria-hidden />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
