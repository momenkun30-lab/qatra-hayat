'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

/** صاحب الطلب: «تم توفير الدم» أو «إلغاء الطلب» */
export default function OwnerActions({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<'' | 'fulfilled' | 'cancel'>('');
  const [error, setError] = useState('');

  async function act(action: 'fulfilled' | 'cancel') {
    if (action === 'cancel' && !window.confirm('إلغاء الطلب؟ لن يظهر للمتبرعين بعد الآن.')) return;
    setBusy(action);
    setError('');
    try {
      const res = await fetch(`/api/requests/${requestId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر التنفيذ');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy('');
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={!!busy} onClick={() => act('fulfilled')} className="btn-ok">
          {busy === 'fulfilled' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <CheckCircle2 size={18} aria-hidden />}
          تم توفير الدم
        </button>
        <button type="button" disabled={!!busy} onClick={() => act('cancel')} className="btn-secondary">
          {busy === 'cancel' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <XCircle size={18} aria-hidden />}
          إلغاء الطلب
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
