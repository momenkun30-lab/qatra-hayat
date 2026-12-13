'use client';

import { useId, useRef, useState, type ReactNode } from 'react';

/**
 * النص التعريفي: يظهر الجزء الأول فقط، ويبقى الباقي في الصفحة (لمحركات البحث) مخفياً حتى «إظهار المزيد».
 * فتح/إغلاق بانسيابية عبر grid-template-rows، ومحتوى مغلق غير قابل للتركيز (inert).
 * variant="space": داخل لوحة SD GENESIS الفضائية (نص أكبر وألوان الهوية).
 */
const KEY_LINE = 'بنينا نظاماً يجعل المريض يجدك قبل أن يفوت الأوان.';
const SPLIT = /(قطرة حياة|SD GENESIS|بنينا نظاماً يجعل المريض يجدك قبل أن يفوت الأوان\.)/g;

/** يلوّن أسماء الهوية والجملة المحورية فقط؛ النص نفسه لا يتغير حرفاً واحداً */
function rich(text: string): ReactNode[] {
  return text.split(SPLIT).map((part, i) => {
    if (part === 'قطرة حياة') return <span key={i} className="sdg-hl sdg-hl--brand">{part}</span>;
    if (part === 'SD GENESIS') return <span key={i} className="sdg-hl sdg-hl--sdg">{part}</span>;
    if (part === KEY_LINE) return <span key={i} className="sdg-hl sdg-hl--key">{part}</span>;
    return part;
  });
}

export default function ExpandableAbout({
  lead,
  rest,
  variant = 'card',
}: {
  lead: string;
  rest: string[];
  variant?: 'card' | 'space';
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const cardRef = useRef<HTMLElement>(null);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (!next) {
      // عند الطيّ: إن كان بداية النص خارج الشاشة نعيده بلطف للأعلى
      const top = cardRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <article ref={cardRef} className={`qh-about ${variant === 'space' ? 'qh-about--space' : ''}`} aria-label="عن قطرة حياة">
      <p className="qh-about__p">{rich(lead)}</p>
      <div id={id} className="qh-about__more" data-open={open} inert={!open}>
        <div className="qh-about__inner">
          {rest.map((p, i) => (
            <p key={i} className="qh-about__p">
              {rich(p)}
            </p>
          ))}
        </div>
      </div>
      <button type="button" className="qh-about__toggle" aria-expanded={open} aria-controls={id} onClick={toggle}>
        {open ? 'عرض أقل' : 'إظهار المزيد'}
        <span aria-hidden className="qh-about__arrow">{open ? '↑' : '↓'}</span>
      </button>
    </article>
  );
}
