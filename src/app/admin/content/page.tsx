import { Eye, EyeOff, Trash2 } from 'lucide-react';
import AdminButton from '@/components/admin/AdminButton';
import QuoteForm from '@/components/admin/QuoteForm';
import { db } from '@/lib/db';
import { C, list, type QuoteDoc } from '@/lib/models';
import { QUOTE_KINDS, QUOTE_PLACEMENTS, type QuoteKind, type QuotePlacement } from '@/lib/constants';

export default async function AdminContent() {
  const fs = await db();
  const quotes = (await list<QuoteDoc>(fs.collection(C.quotes))).sort((a, b) => +new Date(b.createdAt ?? 0) - +new Date(a.createdAt ?? 0));
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="grid content-start gap-3">
        {quotes.map((q) => {
          const id = String(q._id);
          return (
            <article key={id} className={`card p-4 ${q.active ? '' : 'opacity-60'}`}>
              <p className="text-[16px] leading-8">{q.text}</p>
              <p className="mt-1 text-[13px] text-ink-soft">
                {QUOTE_KINDS[q.kind as QuoteKind]}
                {q.source && ` · ${q.source}`}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(q.placements ?? []).map((p) => (
                  <span key={p} className="badge bg-mist text-ink-soft">{QUOTE_PLACEMENTS[p as QuotePlacement]}</span>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {q.active ? (
                  <AdminButton url={`/api/admin/quotes/${id}`} body={{ active: false }} label="إخفاء" icon={<EyeOff size={14} aria-hidden />} />
                ) : (
                  <AdminButton url={`/api/admin/quotes/${id}`} body={{ active: true }} label="إظهار" tone="ok" icon={<Eye size={14} aria-hidden />} />
                )}
                <AdminButton url={`/api/admin/quotes/${id}`} method="DELETE" label="حذف" tone="danger" confirm="حذف هذا النص؟" icon={<Trash2 size={14} aria-hidden />} />
              </div>
            </article>
          );
        })}
      </div>
      <div className="lg:sticky lg:top-24 lg:self-start">
        <QuoteForm />
      </div>
    </div>
  );
}
