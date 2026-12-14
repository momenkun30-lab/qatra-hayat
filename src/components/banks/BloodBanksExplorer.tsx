'use client';

import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, Clock, Hospital, MapPin, Navigation, Search, X } from 'lucide-react';
import SimpleMap, { type MapHandle } from './SimpleMap';
import { BLOOD_BANKS, directionsFor, normalizeAr, type BloodBank } from '@/lib/sudanData';
import { SUDAN_LOCALITIES } from '@/lib/localities';

type StateLite = { code: string; nameAr: string };
type Suggestion =
  | { kind: 'bank'; id: string; label: string; sub: string }
  | { kind: 'state'; code: string; label: string; sub: string }
  | { kind: 'city'; code: string; city: string; label: string; sub: string };

const SUDAN = { lat: 15.4, lng: 30.2, zoom: 5 };

/** بنوك الدم: بحث ذكي بالمنطقة أو المدينة أو الولاية أو المستشفى، وخريطة تفاعلية، وبطاقة وصف تفصيلية */
export default function BloodBanksExplorer({ states }: { states: StateLite[] }) {
  const map = useRef<MapHandle | null>(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [stateFilter, setStateFilter] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const stateName = useMemo(() => new Map(states.map((s) => [s.code, s.nameAr])), [states]);
  const banks = useMemo(() => (stateFilter ? BLOOD_BANKS.filter((b) => b.stateCode === stateFilter) : BLOOD_BANKS), [stateFilter]);
  const sel = BLOOD_BANKS.find((b) => b.id === selected) ?? null;

  // اقتراحات تلقائية: بنوك، ولايات، مدن/محليات
  const suggestions = useMemo<Suggestion[]>(() => {
    const term = normalizeAr(q);
    if (term.length < 2) return [];
    const has = (s: string) => normalizeAr(s).includes(term);
    const out: Suggestion[] = [];
    for (const s of states) if (has(s.nameAr)) out.push({ kind: 'state', code: s.code, label: `ولاية ${s.nameAr}`, sub: `${BLOOD_BANKS.filter((b) => b.stateCode === s.code).length} بنك دم` });
    const seen = new Set<string>();
    for (const b of BLOOD_BANKS) {
      if (has(b.name) || has(b.hospital) || has(b.cityLabel) || has(b.city) || has(b.description)) {
        out.push({ kind: 'bank', id: b.id, label: b.name, sub: `${b.cityLabel} · ${stateName.get(b.stateCode) ?? ''}` });
        seen.add(`${b.stateCode}|${b.city}`);
      }
    }
    for (const s of SUDAN_LOCALITIES) {
      for (const city of s.localities) {
        if (has(city) && !seen.has(`${s.code}|${city}`)) {
          out.push({ kind: 'city', code: s.code, city, label: city, sub: `مدينة / محلية · ${stateName.get(s.code) ?? ''}` });
        }
      }
    }
    return out.slice(0, 8);
  }, [q, states, stateName]);

  function pickBank(b: BloodBank) {
    setSelected(b.id);
    setNote('');
    map.current?.flyTo(b.lat, b.lng, 13);
  }
  function pickState(code: string) {
    setStateFilter(code);
    setSelected(null);
    const pts = code ? BLOOD_BANKS.filter((b) => b.stateCode === code) : BLOOD_BANKS;
    if (pts.length === 1) map.current?.flyTo(pts[0].lat, pts[0].lng, 11);
    else map.current?.fitPoints(pts, 11);
  }
  function choose(s: Suggestion) {
    setOpen(false);
    if (s.kind === 'bank') {
      const b = BLOOD_BANKS.find((x) => x.id === s.id)!;
      setStateFilter(b.stateCode);
      setQ(b.name);
      pickBank(b);
    } else if (s.kind === 'state') {
      setQ(s.label);
      setNote('');
      pickState(s.code);
    } else {
      setQ(s.city);
      const inCity = BLOOD_BANKS.filter((b) => b.stateCode === s.code && b.city === s.city);
      if (inCity.length) {
        setStateFilter(s.code);
        pickBank(inCity[0]);
      } else {
        pickState(s.code);
        setNote(`لا يوجد بنك دم مسجّل في ${s.city} حالياً؛ هذه بنوك الدم في ولاية ${stateName.get(s.code) ?? ''}.`);
      }
    }
  }

  return (
    <div className="grid gap-5">
      {/* تنبيه الظروف الميدانية */}
      <p role="note" className="flex gap-2.5 rounded-2xl border border-wait/30 bg-wait-soft px-4 py-3 text-[15px] leading-7 text-ink">
        <AlertTriangle size={19} className="mt-1 shrink-0 text-wait" aria-hidden />
        تواصل مع المستشفى مسبقاً للتأكد من مواعيد العمل وتوفر الفصائل، نظراً للظروف الميدانية المتغيرة.
      </p>

      {/* البحث الذكي + فلتر الولاية */}
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => window.setTimeout(() => setOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && suggestions[0]) {
                e.preventDefault();
                choose(suggestions[0]);
              }
            }}
            placeholder="ابحث بالمنطقة أو المدينة أو الولاية أو المستشفى"
            aria-label="ابحث عن بنك دم"
            aria-autocomplete="list"
            aria-expanded={open && suggestions.length > 0}
            className="field ps-11 pe-10"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ('');
                setNote('');
              }}
              className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-soft hover:text-ink"
              aria-label="مسح البحث"
            >
              <X size={16} aria-hidden />
            </button>
          )}
          {open && suggestions.length > 0 && (
            <ul role="listbox" className="qh-suggest">
              {suggestions.map((s, i) => (
                <li key={`${s.kind}-${i}`}>
                  <button type="button" role="option" aria-selected={false} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(s)}>
                    <span className="qh-suggest__icon" aria-hidden>
                      {s.kind === 'bank' ? <Hospital size={16} /> : <MapPin size={16} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{s.label}</span>
                      <span className="block truncate text-[13px] text-ink-soft">{s.sub}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <select value={stateFilter} onChange={(e) => { setNote(''); pickState(e.target.value); }} className="field sm:w-56" aria-label="فلتر الولاية">
          <option value="">كل الولايات ({BLOOD_BANKS.length})</option>
          {states.map((s) => (
            <option key={s.code} value={s.code}>
              {s.nameAr} ({BLOOD_BANKS.filter((b) => b.stateCode === s.code).length})
            </option>
          ))}
        </select>
      </div>
      {note && <p className="-mt-2 text-[14px] font-semibold text-nile">{note}</p>}

      <div className="qh-banks-grid">
        {/* الخريطة الكبيرة */}
        <SimpleMap
          points={banks.map((b) => ({ id: b.id, lat: b.lat, lng: b.lng, title: b.name }))}
          selected={selected}
          onSelect={(id) => {
            const b = BLOOD_BANKS.find((x) => x.id === id);
            if (b) pickBank(b);
          }}
          handleRef={map}
          initial={SUDAN}
        />

        {/* بطاقة الوصف + القائمة */}
        <div className="grid content-start gap-4">
          {sel ? (
            <article className="qh-bankcard" aria-live="polite">
              <p className="qh-bankcard__kicker">
                <MapPin size={14} aria-hidden />
                {sel.cityLabel} · ولاية {stateName.get(sel.stateCode)}
              </p>
              <h2 className="qh-bankcard__title">{sel.name}</h2>
              <p className="qh-bankcard__hospital">
                <Hospital size={16} aria-hidden />
                {sel.hospital}
              </p>
              <p className="qh-bankcard__desc">{sel.description}</p>
              {sel.h24 && (
                <p className="qh-bankcard__badge">
                  <Clock size={14} aria-hidden />
                  يعمل على مدار 24 ساعة
                </p>
              )}
              <a href={directionsFor(sel)} target="_blank" rel="noopener noreferrer" className="btn-primary mt-4 w-full min-h-[50px]">
                <Navigation size={18} aria-hidden />
                فتح في خرائط قوقل (Directions)
              </a>
              <p className="mt-2 text-[12.5px] leading-6 text-ink-soft">الموقع على الخريطة تقريبي (مركز المدينة)، وزر الاتجاهات يوصلك إلى المستشفى نفسه في خرائط Google.</p>
            </article>
          ) : (
            <p className="rounded-2xl border border-dashed border-line bg-white px-4 py-5 text-center text-[15px] leading-7 text-ink-soft">
              اختر بنك دم من الخريطة أو القائمة لعرض وصف موقعه والاتجاهات.
            </p>
          )}

          <ul className="qh-banklist" aria-label="قائمة بنوك الدم">
            {banks.map((b) => (
              <li key={b.id}>
                <button type="button" onClick={() => pickBank(b)} aria-pressed={b.id === selected} className={b.id === selected ? 'is-on' : ''}>
                  <span className="block font-semibold leading-6">{b.name}</span>
                  <span className="block text-[13px] text-ink-soft">
                    {b.cityLabel} · {stateName.get(b.stateCode)}
                    {b.h24 ? ' · 24 ساعة' : ''}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
