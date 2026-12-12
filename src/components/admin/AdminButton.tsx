'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

type Props = {
  url: string;
  method?: 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  label: string;
  confirm?: string;
  tone?: 'default' | 'danger' | 'ok';
  icon?: React.ReactNode;
};

export default function AdminButton({ url, method = 'PATCH', body, label, confirm, tone = 'default', icon }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const tones = {
    default: 'border-line bg-white text-ink hover:bg-mist',
    danger: 'border-brand/20 bg-brand-blush text-brand-deep hover:bg-brand/15',
    ok: 'border-ok/20 bg-ok-soft text-ok hover:brightness-95',
  };
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          if (confirm && !window.confirm(confirm)) return;
          setBusy(true);
          setError('');
          try {
            const res = await fetch(url, {
              method,
              headers: { 'Content-Type': 'application/json' },
              body: body === undefined ? undefined : JSON.stringify(body),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر التنفيذ');
            router.refresh();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 text-[13px] font-semibold transition-colors disabled:opacity-50 ${tones[tone]}`}
      >
        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : icon}
        {label}
      </button>
      {error && <span className="mt-1 text-[12px] text-brand-deep">{error}</span>}
    </span>
  );
}
