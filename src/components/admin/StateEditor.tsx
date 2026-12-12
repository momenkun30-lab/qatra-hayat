'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

type S = { code: string; nameAr: string; neighbors: string[]; active: boolean };

export default function StateEditor({ state, all }: { state: S; all: S[] }) {
  const router = useRouter();
  const [neighbors, setNeighbors] = useState<string[]>(state.neighbors);
  const [active, setActive] = useState(state.active);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const dirty = active !== state.active || neighbors.slice().sort().join() !== state.neighbors.slice().sort().join();

  return (
    <details className="card p-4">
      <summary className="flex cursor-pointer items-center justify-between gap-3">
        <span className="font-bold">
          {state.nameAr} <span className="ltr text-[13px] text-ink-soft">{state.code}</span>
        </span>
        <span className="text-[13px] text-ink-soft">
          {state.active ? `${state.neighbors.length} مجاورة` : 'غير مفعّلة'}
        </span>
      </summary>
      <div className="mt-4 grid gap-4">
        <label className="flex items-center gap-2 text-[15px]">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-5 w-5 accent-brand" />
          الولاية مفعّلة في البحث والتسجيل
        </label>
        <fieldset>
          <legend className="mb-2 text-[14px] font-semibold">الولايات المجاورة (يُحفظ التجاور في الاتجاهين)</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {all
              .filter((s) => s.code !== state.code)
              .map((s) => (
                <label key={s.code} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-[14px] has-[:checked]:border-brand/40 has-[:checked]:bg-brand-blush/50">
                  <input
                    type="checkbox"
                    checked={neighbors.includes(s.code)}
                    onChange={(e) => setNeighbors((p) => (e.target.checked ? [...p, s.code] : p.filter((c) => c !== s.code)))}
                    className="accent-brand"
                  />
                  {s.nameAr}
                </label>
              ))}
          </div>
        </fieldset>
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={!dirty || busy}
            onClick={async () => {
              setBusy(true);
              setMsg('');
              try {
                const res = await fetch(`/api/admin/states/${state.code}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ active, neighbors }),
                });
                const json = await res.json();
                if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر الحفظ');
                setMsg('تم الحفظ');
                router.refresh();
              } catch (e) {
                setMsg((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
            className="btn-primary min-h-[42px]"
          >
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
            حفظ
          </button>
          {msg && <span className="text-[14px] text-ink-soft">{msg}</span>}
        </div>
      </div>
    </details>
  );
}
