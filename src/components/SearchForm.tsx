import { Search } from 'lucide-react';
import type { StateOption } from '@/lib/data';

type Props = {
  states: StateOption[];
  bloodTypes: string[];
  defaultState?: string;
  defaultType?: string;
  compact?: boolean;
};

/** نموذج بحث يعمل بدون JavaScript (GET) — مناسب للإنترنت الضعيف */
export default function SearchForm({ states, bloodTypes, defaultState, defaultType, compact }: Props) {
  return (
    <form action="/search/results" method="get" className={compact ? 'grid gap-5' : 'grid gap-7'}>
      <div>
        <label htmlFor="state" className="label">
          الولاية
        </label>
        <select id="state" name="state" required defaultValue={defaultState ?? ''} className="field">
          <option value="" disabled>
            اختر الولاية التي يوجد بها المريض
          </option>
          {states.map((s) => (
            <option key={s.code} value={s.code}>
              {s.nameAr}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="label">فصيلة الدم المطلوبة</legend>
        <div className="grid grid-cols-4 gap-2.5" dir="ltr">
          {bloodTypes.map((t, i) => (
            <label key={t} className="relative">
              <input
                type="radio"
                name="type"
                value={t}
                required={i === 0}
                defaultChecked={defaultType === t}
                className="peer sr-only"
              />
              <span className="flex h-14 cursor-pointer select-none items-center justify-center rounded-2xl border border-line bg-white text-[19px] font-bold text-ink transition-all duration-200 hover:border-brand/40 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-checked:shadow-glow peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20 active:scale-95">
                {t}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="btn-primary min-h-[56px] text-[18px]">
        <Search size={20} aria-hidden />
        ابحث عن متبرع
      </button>
    </form>
  );
}
