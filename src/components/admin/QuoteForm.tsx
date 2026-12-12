'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Plus } from 'lucide-react';
import { QUOTE_KINDS, QUOTE_PLACEMENTS, type QuoteKind, type QuotePlacement } from '@/lib/constants';

export default function QuoteForm() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [kind, setKind] = useState<QuoteKind>('human');
  const [source, setSource] = useState('');
  const [placements, setPlacements] = useState<QuotePlacement[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  return (
    <form
      className="card grid gap-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const res = await fetch('/api/admin/quotes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, kind, source, placements, active: true }),
          });
          const json = await res.json();
          if (!res.ok || !json.ok) throw new Error(Object.values(json.fields ?? {})[0] as string ?? json.error ?? 'تعذّر الحفظ');
          setText('');
          setSource('');
          setPlacements([]);
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="text-[17px] font-bold">إضافة نص</h2>
      <div>
        <label htmlFor="qtext" className="label">النص</label>
        <textarea id="qtext" value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={400} className="field py-3" required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="qkind" className="label">النوع</label>
          <select id="qkind" value={kind} onChange={(e) => setKind(e.target.value as QuoteKind)} className="field">
            {(Object.keys(QUOTE_KINDS) as QuoteKind[]).map((k) => <option key={k} value={k}>{QUOTE_KINDS[k]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="qsource" className="label">المصدر {kind !== 'human' && <span className="text-brand">(إلزامي)</span>}</label>
          <input id="qsource" value={source} onChange={(e) => setSource(e.target.value)} placeholder="مثال: صحيح مسلم، رقم 2699" className="field" />
        </div>
      </div>
      {kind !== 'human' && (
        <p className="rounded-xl bg-wait-soft px-3 py-2 text-[14px] leading-6">
          لا تنسب أي نص للقرآن أو السنة قبل التحقق من نصه ومصدره ورقمه ودرجة صحته من مصدر موثوق.
        </p>
      )}
      <fieldset>
        <legend className="label">أين يظهر</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(QUOTE_PLACEMENTS) as QuotePlacement[]).map((p) => (
            <label key={p} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-[14px] has-[:checked]:border-brand/40 has-[:checked]:bg-brand-blush/50">
              <input
                type="checkbox"
                checked={placements.includes(p)}
                onChange={(e) => setPlacements((prev) => (e.target.checked ? [...prev, p] : prev.filter((x) => x !== p)))}
                className="accent-brand"
              />
              {QUOTE_PLACEMENTS[p]}
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="error-text">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Plus size={18} aria-hidden />}
        إضافة
      </button>
    </form>
  );
}
