'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { HandHeart, Loader2, Undo2 } from 'lucide-react';

/** «أستطيع المساعدة» بموافقة صريحة على مشاركة الرقم مع صاحب الطلب، مع إمكانية التراجع */
export default function RespondButton({ requestId, responded, phone }: { requestId: string; responded: boolean; phone: string }) {
  const router = useRouter();
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function call(method: 'POST' | 'DELETE') {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/requests/${requestId}/respond`, { method, headers: { 'Content-Type': 'application/json' } });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر التنفيذ');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (responded) {
    return (
      <div>
        <button type="button" disabled={busy} onClick={() => call('DELETE')} className="btn-ghost">
          {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Undo2 size={18} aria-hidden />}
          تراجع عن الاستجابة
        </button>
        {error && <p className="error-text">{error}</p>}
      </div>
    );
  }
  return (
    <div className="grid gap-3">
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4 has-[:checked]:border-brand/40 has-[:checked]:bg-brand-blush/50">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 accent-[#C81E3A]" />
        <span className="text-[15px] leading-7">
          أوافق على أن يظهر رقمي <span className="ltr font-semibold">{phone}</span> لصاحب هذا الطلب ليتواصل معي.
        </span>
      </label>
      <button type="button" disabled={!agree || busy} onClick={() => call('POST')} className="btn-primary min-h-[56px] text-[17px]">
        {busy ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <HandHeart size={20} aria-hidden />}
        أستطيع المساعدة
      </button>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
