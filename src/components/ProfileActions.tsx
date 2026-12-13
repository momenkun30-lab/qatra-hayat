'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Droplet, Eye, EyeOff, Loader2, LogOut, Trash2 } from 'lucide-react';
import { DONATION_TYPES, type DonationType } from '@/lib/constants';

async function post(url: string, body: unknown, method = 'POST') {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.ok) throw new Error(json.error ?? 'تعذّر تنفيذ الطلب');
  return json;
}

export function ConfirmReady() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await post('/api/donor/status', { action: 'confirm' });
            router.refresh();
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
        className="btn-ok w-full sm:w-auto"
      >
        {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <CheckCircle2 size={18} aria-hidden />}
        أنا بصحة جيدة ومستعد للتبرع
      </button>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}

export function VisibilityToggle({ visible }: { visible: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await post('/api/donor/status', { action: visible ? 'hide' : 'show' });
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
      className="btn-secondary"
    >
      {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
      {visible ? 'إخفائي من البحث مؤقتاً' : 'إظهاري في البحث'}
    </button>
  );
}

export function LogDonation({ today }: { today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [donatedAt, setDonatedAt] = useState(today);
  const [type, setType] = useState<DonationType>('whole_blood');
  const [custom, setCustom] = useState(false);
  const [customUntil, setCustomUntil] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-primary">
        <Droplet size={18} aria-hidden />
        سجّلت تبرعاً
      </button>
    );
  }

  return (
    <form
      className="card grid animate-fade-up gap-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          await post('/api/donor/donation', { donatedAt, type, customUntil: custom ? customUntil : null });
          setOpen(false);
          router.refresh();
        } catch (err) {
          setError((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 className="text-[18px] font-bold">شكراً لعطائك! متى تبرعت؟</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="donatedAt" className="label">تاريخ التبرع</label>
          <input id="donatedAt" type="date" max={today} value={donatedAt} onChange={(e) => setDonatedAt(e.target.value)} required className="field" />
        </div>
        <div>
          <label htmlFor="dtype" className="label">نوع التبرع</label>
          <select id="dtype" value={type} onChange={(e) => setType(e.target.value as DonationType)} className="field">
            {(Object.keys(DONATION_TYPES) as DonationType[]).map((k) => (
              <option key={k} value={k}>{DONATION_TYPES[k]}</option>
            ))}
          </select>
        </div>
      </div>
      <label className="flex items-center gap-3 text-[15px]">
        <input type="checkbox" checked={custom} onChange={(e) => setCustom(e.target.checked)} className="h-5 w-5 accent-brand" />
        حدد لي بنك الدم أو الطبيب موعداً أبعد للتبرع القادم
      </label>
      {custom && (
        <div>
          <label htmlFor="customUntil" className="label">الموعد الذي أخبروك به</label>
          <input id="customUntil" type="date" min={today} value={customUntil} onChange={(e) => setCustomUntil(e.target.value)} required className="field" />
        </div>
      )}
      <p className="hint">سنخفيك من البحث حتى نهاية فترة الراحة، ثم نذكّرك لتؤكد جاهزيتك.</p>
      {error && <p role="alert" className="error-text">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className="btn-primary flex-1">
          {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
          حفظ
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">إلغاء</button>
      </div>
    </form>
  );
}

/** إنهاء الجلسة على الخادم ثم الانتقال */
async function endSession(to: string) {
  await fetch('/api/session', { method: 'DELETE' }).catch(() => undefined);
  window.location.assign(to);
}

export function SignOutButton() {
  return (
    <button type="button" onClick={() => endSession('/')} className="btn-ghost">
      <LogOut size={18} aria-hidden />
      تسجيل الخروج
    </button>
  );
}

export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const word = 'حذف';

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost text-brand-deep hover:bg-brand-blush">
        <Trash2 size={18} aria-hidden />
        حذف حسابي نهائياً
      </button>
    );
  }
  return (
    <div className="grid gap-3 rounded-card border border-brand/20 bg-brand-blush/50 p-4">
      <p className="text-[15px] leading-7">
        سيُحذف ملفك ورقمك وكل بياناتك نهائياً ولا يمكن استرجاعها. للتأكيد اكتب كلمة <b>{word}</b>:
      </p>
      <input value={text} onChange={(e) => setText(e.target.value)} className="field" aria-label="اكتب كلمة التأكيد" />
      {error && <p className="error-text">{error}</p>}
      <div className="flex gap-3">
        <button
          type="button"
          disabled={text.trim() !== word || busy}
          onClick={async () => {
            setBusy(true);
            try {
              await post('/api/donor', {}, 'DELETE');
              await endSession('/?deleted=1');
            } catch (e) {
              setError((e as Error).message);
              setBusy(false);
            }
          }}
          className="btn bg-brand-deep text-white"
        >
          {busy && <Loader2 size={18} className="animate-spin" aria-hidden />}
          حذف نهائي
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost">تراجع</button>
      </div>
    </div>
  );
}
