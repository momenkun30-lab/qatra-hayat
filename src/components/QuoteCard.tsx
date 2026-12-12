import type { QuoteView } from '@/lib/data';

export default function QuoteCard({ quote, tone = 'soft' }: { quote: QuoteView | null; tone?: 'soft' | 'plain' }) {
  if (!quote) return null;
  const sacred = quote.kind !== 'human';
  return (
    <figure
      className={`relative overflow-hidden rounded-card px-6 py-6 text-center ${
        tone === 'soft' ? 'border border-brand/10 bg-gradient-to-b from-brand-blush/70 to-white' : 'bg-white'
      }`}
    >
      <blockquote className={`${sacred ? 'text-[21px] leading-[2.1] sm:text-[23px]' : 'text-[19px] leading-9'} font-semibold text-ink`}>
        {quote.text}
      </blockquote>
      {quote.source && (
        <figcaption className="mt-3 text-[14px] text-ink-soft">
          <cite className="not-italic">{quote.source}</cite>
        </figcaption>
      )}
    </figure>
  );
}
