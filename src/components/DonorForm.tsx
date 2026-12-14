'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Info, Loader2, MapPin } from 'lucide-react';
import type { StateOption } from '@/lib/data';
import { pushLocation, setLocationSync } from '@/lib/locationSync';
import { localitiesOf, orderStates } from '@/lib/localities';

export type DonorFormValues = {
  fullName: string;
  bloodType: string;
  phone: string;
  phone2: string;
  email: string;
  stateCode: string;
  city: string;
  sex: '' | 'male' | 'female';
  /** العمر كنص في الحقل */
  age: string;
  /** null = لم يُجب بعد */
  hasChronicDisease: boolean | null;
  showPhone: boolean;
  showOnLeaderboard?: boolean;
  locationConsent?: boolean;
};

type Props = {
  mode: 'create' | 'edit';
  states: StateOption[];
  bloodTypes: string[];
  initial: DonorFormValues;
};

export default function DonorForm({ mode, states, bloodTypes, initial }: Props) {
  const router = useRouter();
  const [v, setV] = useState<DonorFormValues>(initial);
  const [step, setStep] = useState<1 | 2>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const twoSteps = mode === 'create';

  const set = <K extends keyof DonorFormValues>(k: K, val: DonorFormValues[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };

  function checkStep1(): boolean {
    const e: Record<string, string> = {};
    if (v.fullName.trim().length < 3) e.fullName = 'اكتب اسمك الكامل';
    if (!v.bloodType) e.bloodType = 'اختر فصيلة الدم';
    if (!v.sex) e.sex = 'اختر الجنس';
    const age = Number(v.age);
    if (!v.age.trim()) e.age = 'اكتب عمرك';
    else if (!Number.isInteger(age)) e.age = 'اكتب عمرك بالسنوات';
    else if (age < 18) e.age = 'يجب أن يكون عمر المتبرع 18 سنة على الأقل';
    else if (age > 65) e.age = 'يجب ألا يزيد عمر المتبرع على 65 سنة';
    if (v.hasChronicDisease === null) e.hasChronicDisease = 'أجب عن هذا السؤال';
    else if (v.hasChronicDisease) e.hasChronicDisease = 'لسلامتك وسلامة المريض لا يمكن التسجيل مع وجود مرض مزمن';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (twoSteps && step === 1) {
      if (checkStep1()) setStep(2);
      return;
    }
    if (!checkStep1()) {
      setStep(1);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/donor', {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, age: Number(v.age), hasChronicDisease: v.hasChronicDisease }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrors({ ...(json.fields ?? {}), _: json.error ?? 'تعذّر الحفظ' });
        if (json.fields && ['fullName', 'bloodType', 'sex', 'age', 'hasChronicDisease'].some((k) => k in json.fields)) setStep(1);
        return;
      }
      // تحديث الموقع التلقائي: يُطلب إذن المتصفح فقط بعد موافقة المتبرع
      setLocationSync(Boolean(v.locationConsent));
      if (v.locationConsent) await pushLocation();
      router.push(mode === 'create' ? '/profile?welcome=1' : '/profile?saved=1');
      router.refresh();
    } catch {
      setErrors({ _: 'تعذّر الاتصال، تأكد من الإنترنت وحاول مرة أخرى' });
    } finally {
      setBusy(false);
    }
  }

  const showStep1 = !twoSteps || step === 1;
  const showStep2 = !twoSteps || step === 2;

  return (
    <form onSubmit={submit} noValidate className="grid gap-6">
      {twoSteps && (
        <div className="flex items-center gap-3" aria-label={`الخطوة ${step} من 2`}>
          <span className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-brand' : 'bg-line'}`} />
          <span className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-brand' : 'bg-line'}`} />
          <span className="text-[13px] font-semibold text-ink-soft">{step} / 2</span>
        </div>
      )}

      {showStep1 && (
        <div className="grid animate-fade-up gap-6">
          <div>
            <label htmlFor="fullName" className="label">الاسم الكامل</label>
            <input id="fullName" value={v.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" maxLength={80} className="field" />
            <p className="hint">يظهر للباحثين اسمك الأول وأول حرف من اسم والدك فقط.</p>
            {errors.fullName && <p className="error-text">{errors.fullName}</p>}
          </div>

          <fieldset>
            <legend className="label">فصيلة دمك</legend>
            <div className="grid grid-cols-4 gap-2.5" dir="ltr">
              {bloodTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set('bloodType', t)}
                  aria-pressed={v.bloodType === t}
                  className={`h-14 rounded-2xl border text-[19px] font-bold transition-all duration-200 active:scale-95 ${
                    v.bloodType === t ? 'border-brand bg-brand text-white shadow-glow' : 'border-line bg-white hover:border-brand/40'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <p className="hint">لا تعرف فصيلتك؟ يمكنك معرفتها بفحص بسيط في أي مختبر أو بنك دم.</p>
            {errors.bloodType && <p className="error-text">{errors.bloodType}</p>}
          </fieldset>

          <fieldset>
            <legend className="label">الجنس</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {([['male', 'ذكر'], ['female', 'أنثى']] as const).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => set('sex', val)}
                  aria-pressed={v.sex === val}
                  className={`h-12 rounded-2xl border text-[16px] font-semibold transition-all duration-200 ${
                    v.sex === val ? 'border-brand bg-brand-blush text-brand-deep' : 'border-line bg-white hover:border-ink/20'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="hint">نستخدمه فقط لحساب فترة الراحة بين التبرعات، ولا يظهر لأحد.</p>
            {errors.sex && <p className="error-text">{errors.sex}</p>}
          </fieldset>

          <div>
            <label htmlFor="age" className="label">العمر</label>
            <input
              id="age"
              type="number"
              inputMode="numeric"
              min={18}
              max={65}
              value={v.age}
              onChange={(e) => set('age', e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
              placeholder="بالسنوات"
              className="field"
            />
            <p className="hint">التبرع بالدم متاح من عمر 18 إلى 65 سنة. لا يظهر عمرك لأحد.</p>
            {errors.age && <p className="error-text">{errors.age}</p>}
          </div>

          <fieldset>
            <legend className="label">هل تعاني من أي أمراض مزمنة؟</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {([[false, 'لا'], [true, 'نعم']] as const).map(([val, label]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => set('hasChronicDisease', val)}
                  aria-pressed={v.hasChronicDisease === val}
                  className={`h-12 rounded-2xl border text-[16px] font-semibold transition-all duration-200 ${
                    v.hasChronicDisease === val ? 'border-brand bg-brand-blush text-brand-deep' : 'border-line bg-white hover:border-ink/20'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {v.hasChronicDisease === true ? (
              <div role="alert" className="mt-3 rounded-2xl border border-wait/30 bg-wait-soft p-4 text-[15px] leading-7 text-ink">
                <p className="font-semibold">نشكر نيّتك الطيبة 🤍</p>
                <p className="mt-1">
                  لسلامتك وسلامة المريض، تشترط المنصة ألا يكون لدى المتبرع مرض مزمن، لذلك لا يمكن إكمال التسجيل. يمكنك استشارة طبيبك أو بنك الدم مباشرة، ونرجو أن تشاركنا الأجر بنشر المنصة.
                </p>
              </div>
            ) : (
              <p className="hint">مثل السكري أو أمراض القلب أو الكلى أو الضغط. إجابتك لا تظهر لأحد.</p>
            )}
            {errors.hasChronicDisease && v.hasChronicDisease !== true && <p className="error-text">{errors.hasChronicDisease}</p>}
          </fieldset>
        </div>
      )}

      {showStep2 && (
        <div className="grid animate-fade-up gap-6">
          <div>
            <label htmlFor="phone" className="label">رقم التواصل الأول</label>
            <input
              id="phone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              placeholder="09X XXX XXXX"
              value={v.phone}
              onChange={(e) => set('phone', e.target.value)}
              autoComplete="tel"
              className="field text-start"
            />
            {errors.phone && <p className="error-text">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="phone2" className="label">رقم التواصل الثاني</label>
            <input
              id="phone2"
              type="tel"
              inputMode="tel"
              dir="ltr"
              placeholder="01X XXX XXXX"
              value={v.phone2}
              onChange={(e) => set('phone2', e.target.value)}
              className="field text-start"
            />
            <p className="hint">رقم آخر لك أو لأحد أفراد أسرتك، حتى يصلك الباحث إن تعذّر الرقم الأول.</p>
            {errors.phone2 && <p className="error-text">{errors.phone2}</p>}
          </div>

          <div>
            <label htmlFor="email" className="label">البريد الإلكتروني</label>
            <input
              id="email"
              type="email"
              inputMode="email"
              dir="ltr"
              autoComplete="email"
              placeholder="name@example.com"
              value={v.email}
              onChange={(e) => set('email', e.target.value)}
              maxLength={120}
              className="field text-start"
            />
            {errors.email && <p className="error-text">{errors.email}</p>}
            <p className="mt-2 flex gap-2 rounded-xl bg-wait-soft px-3 py-2.5 text-[14px] leading-6 text-ink">
              <Info size={16} className="mt-1 shrink-0 text-wait" aria-hidden />
              سيظهر رقماك وبريدك للأشخاص الذين يبحثون عن متبرعين بالدم، حتى يتمكنوا من التواصل معك عند الحاجة إلى التبرع.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="stateCode" className="label">الولاية</label>
              <select
                id="stateCode"
                value={v.stateCode}
                onChange={(e) => {
                  set('stateCode', e.target.value);
                  set('city', ''); // محليات الولاية الجديدة فقط
                }}
                className="field"
              >
                <option value="" disabled>اختر ولايتك</option>
                {orderStates(states).map((s) => (
                  <option key={s.code} value={s.code}>{s.nameAr}</option>
                ))}
              </select>
              {errors.stateCode && <p className="error-text">{errors.stateCode}</p>}
            </div>
            <div>
              <label htmlFor="city" className="label">المدينة / المحلية</label>
              <select
                id="city"
                value={localitiesOf(v.stateCode).includes(v.city) ? v.city : ''}
                onChange={(e) => set('city', e.target.value)}
                disabled={!v.stateCode}
                className="field disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="" disabled>{v.stateCode ? 'اختر مدينتك / محليتك' : 'اختر الولاية أولاً'}</option>
                {localitiesOf(v.stateCode).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
              {errors.city && <p className="error-text">{errors.city}</p>}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 has-[:checked]:border-brand/40 has-[:checked]:bg-brand-blush/50">
            <input type="checkbox" checked={v.showPhone} onChange={(e) => set('showPhone', e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-brand" />
            <span className="text-[15px] leading-7">
              أوافق على إظهار رقمي هاتفي وبريدي للباحثين عن متبرعين، وأعلم أنني أستطيع إخفاءها أو حذف حسابي في أي وقت.
            </span>
          </label>
          {errors.showPhone && <p className="error-text -mt-4">{errors.showPhone}</p>}

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 has-[:checked]:border-nile/40 has-[:checked]:bg-nile-soft/60">
            <input
              type="checkbox"
              checked={Boolean(v.locationConsent)}
              onChange={(e) => set('locationConsent', e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-nile"
            />
            <span className="text-[15px] leading-7">
              <span className="flex items-center gap-1.5 font-semibold">
                <MapPin size={16} className="text-nile" aria-hidden />
                أوافق على تحديث موقعي تلقائياً
              </span>
              ليظهر اسمي أولاً للمرضى الأقرب إليّ. يُحفظ موقع تقريبي فقط (نحو كيلومتر) ولا يظهر لأحد؛ يرى الباحث المسافة التقريبية فقط. يمكنك إيقافه في أي وقت.
              <span className="block text-[14px] text-ink-soft">اختياري. سيطلب المتصفح إذن الموقع بعد الحفظ.</span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 has-[:checked]:border-nile/40 has-[:checked]:bg-nile-soft/60">
            <input
              type="checkbox"
              checked={Boolean(v.showOnLeaderboard)}
              onChange={(e) => set('showOnLeaderboard', e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-nile"
            />
            <span className="text-[15px] leading-7">
              أوافق على ظهور اسمي الأول والحرف الأول من اسم العائلة في لوحة «الأكثر تبرعاً» عند تأكيد تبرعاتي.
              <span className="block text-[14px] text-ink-soft">اختياري. بدون موافقتك يظهر ترتيبك باسم «متبرع فضّل إخفاء اسمه».</span>
            </span>
          </label>
        </div>
      )}

      {errors._ && (
        <p role="alert" className="rounded-xl bg-brand-blush px-4 py-3 text-[15px] font-semibold text-brand-deep">
          {errors._}
        </p>
      )}

      <div className="flex gap-3">
        {twoSteps && step === 2 && (
          <button type="button" onClick={() => setStep(1)} className="btn-secondary">
            <ArrowRight size={18} aria-hidden />
            رجوع
          </button>
        )}
        <button type="submit" disabled={busy || v.hasChronicDisease === true} className="btn-primary flex-1 min-h-[56px] text-[17px] disabled:cursor-not-allowed disabled:opacity-50">
          {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
          {twoSteps && step === 1 ? 'التالي' : mode === 'create' ? 'انضم كمتبرع' : 'حفظ التعديلات'}
          {twoSteps && step === 1 && <ArrowLeft size={18} aria-hidden />}
        </button>
      </div>
    </form>
  );
}
