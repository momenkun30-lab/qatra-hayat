'use client';

import { useEffect, useRef, useState } from 'react';
import { Info, Loader2, LocateFixed, MapPin, Search, ShieldCheck } from 'lucide-react';
import type { StateOption } from '@/lib/data';
import { normalizeSudanPhone } from '@/lib/phone';
import { loadSeeker, localPhone, saveSeeker } from '@/lib/seeker';
import { localitiesOf, orderStates } from '@/lib/localities';

type Props = {
  states: StateOption[];
  bloodTypes: string[];
  defaultState?: string;
  defaultType?: string;
};

const REASONS = ['عملية جراحية', 'ولادة', 'حادث ونزيف', 'فقر دم حاد', 'أمراض الدم', 'علاج الأورام', 'غسيل الكلى'];

/**
 * البحث عن متبرع: قبل البحث يكتب الباحث تفاصيل الحالة بالترتيب
 * (الفصيلة · الولاية · المحلية · المستشفى · موقع بنك الدم · اسم المريض رباعياً · السبب · الكمية · رقم ١ · رقم ٢)
 * لتُجهَّز منها رسالة جميلة كاملة للمتبرع. التفاصيل تبقى في هذا الجهاز فقط؛
 * إلى المنصة تُرسل الولاية والفصيلة (وموقع المريض التقريبي إن شاركه) فقط.
 */
export default function SearchForm({ states, bloodTypes, defaultState, defaultType }: Props) {
  const [f, setF] = useState({ hospital: '', bankLocation: '', patientName: '', reason: '', units: '1', phone1: '', phone2: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [geo, setGeo] = useState<{ lat: number; lng: number } | null>(null);
  const [geoState, setGeoState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const form = useRef<HTMLFormElement>(null);
  // الولاية ثم محلياتها فقط (قائمة متتالية)
  const [st, setSt] = useState(defaultState ?? '');
  const [area, setArea] = useState('');
  const areas = localitiesOf(st);
  const ordered = orderStates(states);

  useEffect(() => {
    const d = loadSeeker();
    if (d?.stateCode && !defaultState) {
      setSt(d.stateCode);
      if (d.area && localitiesOf(d.stateCode).includes(d.area)) setArea(d.area);
    }
    if (d) setF({ hospital: d.hospital, bankLocation: d.bankLocation, patientName: d.patientName, reason: d.reason, units: String(d.units), phone1: localPhone(d.phone1), phone2: localPhone(d.phone2) });
  }, []);

  const set = (k: keyof typeof f, v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  function locate() {
    if (!('geolocation' in navigator)) return setGeoState('error');
    setGeoState('busy');
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGeo({ lat: Math.round(p.coords.latitude * 100) / 100, lng: Math.round(p.coords.longitude * 100) / 100 });
        setGeoState('done');
      },
      () => setGeoState('error'),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  }

  function onSubmit(e: React.FormEvent) {
    // الأخطاء بترتيب الحقول نفسه حتى يذهب التركيز لأول حقل ناقص
    const errs: Record<string, string> = {};
    const p1 = normalizeSudanPhone(f.phone1);
    const p2 = normalizeSudanPhone(f.phone2);
    const units = Number(f.units);
    if (!st) errs.state = 'اختر الولاية';
    else if (!area) errs.area = 'اختر المحلية';
    if (f.hospital.trim().length < 3) errs.hospital = 'اكتب اسم المستشفى';
    if (f.bankLocation.trim().length < 3) errs.bankLocation = 'اكتب موقع بنك الدم أو الصق رابطه';
    if (f.patientName.trim().split(/\s+/).filter(Boolean).length < 4) errs.patientName = 'اكتب اسم المريض رباعياً';
    if (f.reason.trim().length < 3) errs.reason = 'اكتب سبب الحاجة إلى الدم';
    if (!Number.isInteger(units) || units < 1 || units > 10) errs.units = 'من وحدة واحدة إلى 10 وحدات';
    if (!p1) errs.phone1 = 'اكتب رقم جوال سوداني صحيح، مثل 0912345678';
    if (!p2) errs.phone2 = 'اكتب رقماً ثانياً صحيحاً للتواصل';
    else if (p1 && p1 === p2) errs.phone2 = 'اكتب رقماً مختلفاً عن الرقم الأول';
    const native = form.current?.checkValidity() ?? true;
    if (Object.keys(errs).length || !native) {
      e.preventDefault();
      setErrors(errs);
      form.current?.reportValidity();
      const first = Object.keys(errs)[0];
      if (first) document.getElementById(first)?.focus();
      return;
    }
    saveSeeker({ phone1: p1!, phone2: p2!, hospital: f.hospital.trim(), bankLocation: f.bankLocation.trim(), reason: f.reason.trim(), units, patientName: f.patientName.trim().replace(/\s+/g, ' '), stateCode: st, area });
  }

  const err = (k: string) => errors[k] && <p className="error-text">{errors[k]}</p>;

  return (
    <form ref={form} action="/search/results" method="get" onSubmit={onSubmit} noValidate className="grid gap-6">
      <fieldset>
        <legend className="label">الفصيلة</legend>
        <div className="grid grid-cols-4 gap-2.5" dir="ltr">
          {bloodTypes.map((t, i) => (
            <label key={t} className="relative">
              <input type="radio" name="type" value={t} required={i === 0} defaultChecked={defaultType === t} className="peer sr-only" />
              <span className="flex h-14 cursor-pointer select-none items-center justify-center rounded-2xl border border-line bg-white text-[19px] font-bold text-ink transition-all duration-200 hover:border-brand/40 peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-checked:shadow-glow peer-focus-visible:ring-4 peer-focus-visible:ring-brand/20 active:scale-95">
                {t}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="state" className="label">الولاية</label>
        <select
          id="state"
          name="state"
          required
          value={st}
          onChange={(e) => {
            setSt(e.target.value);
            setArea('');
            setErrors((x) => ({ ...x, state: '', area: '' }));
          }}
          className="field"
        >
          <option value="" disabled>اختر الولاية</option>
          {ordered.map((s) => (
            <option key={s.code} value={s.code}>{s.nameAr}</option>
          ))}
        </select>
        {err('state')}
      </div>

      <div>
        <label htmlFor="area" className="label">المحلية</label>
        <select
          id="area"
          name="area"
          required
          disabled={!st}
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            setErrors((x) => ({ ...x, area: '' }));
          }}
          className="field disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="" disabled>{st ? 'اختر المحلية' : 'اختر الولاية أولاً'}</option>
          {areas.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        {err('area')}
      </div>

      <div>
        <label htmlFor="hospital" className="label">المستشفى</label>
        <input id="hospital" maxLength={120} placeholder="مثال: مستشفى الخرطوم التعليمي" value={f.hospital} onChange={(e) => set('hospital', e.target.value)} className="field" />
        {err('hospital')}
      </div>

      <div>
        <label htmlFor="bankLocation" className="label">موقع بنك الدم</label>
        <input id="bankLocation" maxLength={200} placeholder="مثال: الطابق الأرضي بجوار الطوارئ، أو رابط خرائط Google" value={f.bankLocation} onChange={(e) => set('bankLocation', e.target.value)} className="field" />
        <p className="hint">اكتب وصفاً واضحاً يوصل المتبرع، أو الصق رابط الموقع ليفتحه مباشرة.</p>
        {err('bankLocation')}
      </div>

      <div>
        <label htmlFor="patientName" className="label">اسم المريض (رباعي)</label>
        <input id="patientName" maxLength={120} autoComplete="off" placeholder="الاسم الأول واسم الأب والجد والعائلة" value={f.patientName} onChange={(e) => set('patientName', e.target.value)} className="field" />
        {err('patientName')}
      </div>

      <div>
        <label htmlFor="reason" className="label">السبب</label>
        <input id="reason" list="qh-reasons" maxLength={120} placeholder="مثال: عملية جراحية" value={f.reason} onChange={(e) => set('reason', e.target.value)} className="field" />
        <datalist id="qh-reasons">
          {REASONS.map((r) => (
            <option key={r} value={r} />
          ))}
        </datalist>
        {err('reason')}
      </div>

      <div>
        <label htmlFor="units" className="label">الكمية (عدد الوحدات)</label>
        <input id="units" type="number" inputMode="numeric" min={1} max={10} value={f.units} onChange={(e) => set('units', e.target.value)} className="field" />
        {err('units')}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="phone1" className="label">رقم ١</label>
          <input id="phone1" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="09X XXX XXXX" value={f.phone1} onChange={(e) => set('phone1', e.target.value)} className="field text-start" />
          {err('phone1')}
        </div>
        <div>
          <label htmlFor="phone2" className="label">رقم ٢</label>
          <input id="phone2" type="tel" inputMode="tel" dir="ltr" placeholder="01X XXX XXXX" value={f.phone2} onChange={(e) => set('phone2', e.target.value)} className="field text-start" />
          {err('phone2')}
        </div>
      </div>

      {/* موقع المريض التقريبي (اختياري) لترتيب الأقرب */}
      <div className="rounded-2xl border border-line bg-white p-4">
        <p className="flex items-center gap-2 text-[15px] font-semibold">
          <MapPin size={18} className="text-brand" aria-hidden />
          أظهر المتبرعين الأقرب إلى المريض (اختياري)
        </p>
        <p className="hint">استخدم موقعك الآن إن كنت عند المريض أو في المستشفى. لا يُحفظ ولا يظهر لأحد.</p>
        <button type="button" onClick={locate} disabled={geoState === 'busy'} className="btn-secondary mt-3 min-h-[44px] text-[15px]">
          {geoState === 'busy' ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <LocateFixed size={16} aria-hidden />}
          {geoState === 'done' ? 'تم تحديد الموقع ✓' : 'استخدم موقعي الحالي'}
        </button>
        {geoState === 'error' && <p className="error-text">تعذّر تحديد الموقع. يمكنك البحث بدونه.</p>}
        {geo && (
          <>
            <input type="hidden" name="lat" value={geo.lat} />
            <input type="hidden" name="lng" value={geo.lng} />
          </>
        )}
      </div>

      <p className="flex gap-2 rounded-xl bg-nile-soft px-3 py-2.5 text-[14px] leading-6 text-ink">
        <ShieldCheck size={16} className="mt-1 shrink-0 text-nile" aria-hidden />
        نستخدم هذه التفاصيل لتجهيز رسالة كاملة للمتبرع حين تتواصل معه. تبقى على جهازك فقط ولا تُرسل إلى المنصة.
      </p>

      <button type="submit" className="btn-primary min-h-[56px] text-[18px]">
        <Search size={20} aria-hidden />
        ابحث عن متبرع
      </button>
      <p className="-mt-3 flex items-start gap-2 text-[13px] leading-6 text-ink-soft">
        <Info size={14} className="mt-1 shrink-0" aria-hidden />
        بعد البحث اضغط «إظهار بيانات التواصل» عند أي متبرع، وستجد الرسالة جاهزة لواتساب.
      </p>
    </form>
  );
}
