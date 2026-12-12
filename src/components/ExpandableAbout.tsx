'use client';

import { useId, useRef, useState } from 'react';

/**
 * النص التعريفي: يظهر الجزء الأول فقط، ويبقى الباقي في الصفحة (لمحركات البحث) مخفياً حتى «إظهار المزيد».
 * فتح/إغلاق بانسيابية عبر grid-template-rows، ومحتوى مغلق غير قابل للتركيز (inert).
 */
export default function ExpandableAbout({ lead, rest }: { lead: string; rest: string[] }) {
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
    <article ref={cardRef} className="qh-about" aria-label="عن قطرة حياة">
      <p className="qh-about__p">{lead}</p>
      <div id={id} className="qh-about__more" data-open={open} inert={!open}>
        <div className="qh-about__inner">
          {rest.map((p, i) => (
            <p key={i} className="qh-about__p">
              {p}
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
