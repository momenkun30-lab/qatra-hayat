'use client';

import { useState } from 'react';
import { Flag, Loader2, X } from 'lucide-react';
import { REPORT_REASONS, type ReportReason } from '@/lib/constants';

export default function ReportButton({ donorId }: { donorId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [note, setNote] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return;
    setStatus('sending');
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donorId, reason, note }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر الإرسال');
      setStatus('sent');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'تعذّر الإرسال');
      setStatus('error');
    }
  }

  if (status === 'sent') {
    return <p className="text-[13px] text-ok">شكراً لك، وصل بلاغك وسنراجعه.</p>;
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] text-ink-soft hover:bg-mist hover:text-ink">
        <Flag size={14} aria-hidden />
        الإبلاغ عن بيانات غير صحيحة
      </button>

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/40 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby={`rep-${donorId}`}>
          <form onSubmit={submit} className="card w-full max-w-md animate-fade-up p-5">
            <div className="flex items-center justify-between">
              <h2 id={`rep-${donorId}`} className="text-[18px] font-bold">ما المشكلة؟</h2>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost min-h-[40px] px-2" aria-label="إغلاق">
                <X size={20} aria-hidden />
              </button>
            </div>
            <div className="mt-4 grid gap-2">
              {(Object.keys(REPORT_REASONS) as ReportReason[]).map((r) => (
                <label key={r} className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-4 py-3 has-[:checked]:border-brand has-[:checked]:bg-brand-blush">
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-brand" />
                  <span className="text-[15px]">{REPORT_REASONS[r]}</span>
                </label>
              ))}
            </div>
            <label className="label mt-4" htmlFor={`note-${donorId}`}>
              تفاصيل إضافية (اختياري)
            </label>
            <textarea id={`note-${donorId}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} className="field py-3" />
            {status === 'error' && <p role="alert" className="error-text">{message}</p>}
            <button type="submit" disabled={!reason || status === 'sending'} className="btn-primary mt-4 w-full">
              {status === 'sending' && <Loader2 size={18} className="animate-spin" aria-hidden />}
              إرسال البلاغ
            </button>
          </form>
        </div>
      )}
    </>
  );
}
