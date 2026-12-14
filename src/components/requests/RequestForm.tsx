'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Send } from 'lucide-react';
import { localitiesOf, orderStates } from '@/lib/localities';

type StateOpt = { code: string; nameAr: string };
type Values = { bloodType: string; stateCode: string; city: string; units: string; facility: string; facilityAddress: string; mapsUrl: string; note: string; urgency: 'urgent' | 'normal' };

/** نموذج طلب دم: يُرسل للمراجعة، والإشعارات تخرج بعد موافقة الإدارة */
export default function RequestForm({ states, bloodTypes }: { states: StateOpt[]; bloodTypes: readonly string[] }) {
  const router = useRouter();
  const [v, setV] = useState<Values>({ bloodType: '', stateCode: '', city: '', units: '1', facility: '', facilityAddress: '', mapsUrl: '', note: '', urgency: 'urgent' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setErrors({});
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...v, units: Number(v.units) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setErrors(json.fields ?? {});
        throw new Error(json.error ?? 'تعذّر إرسال الطلب');
      }
      router.push(`/requests/${json.id}?created=1`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card grid gap-6 p-5 sm:p-7" noValidate>
      <fieldset>
        <legend className="label">فصيلة الدم المطلوبة</legend>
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
        {errors.bloodType && <p className="error-text">{errors.bloodType}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="stateCode" className="label">الولاية</label>
          <select
            id="stateCode"
            value={v.stateCode}
            onChange={(e) => {
              set('stateCode', e.target.value);
              set('city', '');
            }}
            className="field"
          >
            <option value="">اختر الولاية</option>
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
            value={v.city}
            onChange={(e) => set('city', e.target.value)}
            disabled={!v.stateCode}
            className="field disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">{v.stateCode ? 'اختر المدينة / المحلية' : 'اختر الولاية أولاً'}</option>
            {localitiesOf(v.stateCode).map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          {errors.city && <p className="error-text">{errors.city}</p>}
        </div>
        <div>
          <label htmlFor="units" className="label">عدد الوحدات</label>
          <input id="units" type="number" inputMode="numeric" min={1} max={10} value={v.units} onChange={(e) => set('units', e.target.value)} className="field" />
          {errors.units && <p className="error-text">{errors.units}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="facility" className="label">المستشفى أو بنك الدم</label>
        <input id="facility" value={v.facility} onChange={(e) => set('facility', e.target.value)} maxLength={120} placeholder="مثال: مستشفى الخرطوم التعليمي" className="field" />
        {errors.facility && <p className="error-text">{errors.facility}</p>}
      </div>

      <div>
        <label htmlFor="facilityAddress" className="label">العنوان أو المنطقة (اختياري)</label>
        <input id="facilityAddress" value={v.facilityAddress} onChange={(e) => set('facilityAddress', e.target.value)} maxLength={200} placeholder="الحي، الشارع، أو أقرب معلم" className="field" />
        {errors.facilityAddress && <p className="error-text">{errors.facilityAddress}</p>}
      </div>

      <div>
        <label htmlFor="mapsUrl" className="label">رابط الموقع على خرائط Google (اختياري)</label>
        <input id="mapsUrl" type="url" dir="ltr" value={v.mapsUrl} onChange={(e) => set('mapsUrl', e.target.value)} maxLength={500} placeholder="https://maps.app.goo.gl/..." className="field text-start" />
        <p className="hint">إن تركته فارغاً سنعرض للمتبرع بحثاً في الخرائط باسم المستشفى.</p>
        {errors.mapsUrl && <p className="error-text">{errors.mapsUrl}</p>}
      </div>

      <fieldset>
        <legend className="label">درجة الاستعجال</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {(['urgent', 'normal'] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => set('urgency', u)}
              aria-pressed={v.urgency === u}
              className={`h-12 rounded-2xl border text-[16px] font-bold transition-all ${
                v.urgency === u ? 'border-brand bg-brand-blush text-brand-deep' : 'border-line bg-white hover:border-brand/40'
              }`}
            >
              {u === 'urgent' ? 'عاجل' : 'عادي'}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="note" className="label">ملاحظة للمتبرعين (اختياري)</label>
        <textarea id="note" value={v.note} onChange={(e) => set('note', e.target.value)} maxLength={300} rows={3} placeholder="مثال: الحضور لبنك الدم قبل الساعة 2 ظهراً" className="field py-3" />
        <p className="hint">لا تكتب اسم المريض أو أي معلومة صحية خاصة به.</p>
        {errors.note && <p className="error-text">{errors.note}</p>}
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-brand-blush px-4 py-3 text-[15px] font-semibold text-brand-deep">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary min-h-[56px] text-[17px]">
        {busy ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <Send size={20} aria-hidden />}
        أرسل الطلب للمراجعة
      </button>
    </form>
  );
}
