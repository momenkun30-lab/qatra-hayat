'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

/**
 * شريط FROM SD GENESIS الثابت أسفل الشاشة (شاشة تسجيل الدخول) بخلفية سوداء.
 * - ثابت (position: fixed) ولا يتحرك مع التمرير، ومستقل عن أي حركة في الصفحة.
 * - يحجز ارتفاعه أسفل الصفحة (padding-bottom على body) فلا يغطي زر Google أو أي محتوى.
 * - حجم خط متوسط يتبع عرض الشاشة، وحارس قياس يصغّره إن لزم حتى لا يخرج حرف عن الشاشة.
 */
const WORDS = ['FROM', 'SD', 'GENESIS'] as const;
/** ترتيب كل حرف داخل العبارة كاملة (مع المسافات) لتوقيت الموجة */
const OFFSETS = [0, 5, 8] as const;
/** ترتيب معكوس: الموجة في الشريط السفلي تسير من اليمين إلى اليسار */
const LAST = 14;

export default function SdGenesisStrip() {
  const barRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    const text = textRef.current;
    if (!bar || !text) return;
    const body = document.body;
    const prevPadding = body.style.paddingBottom;

    const fit = () => {
      text.style.fontSize = '';
      const items = Array.from(text.children) as HTMLElement[];
      const used = items.reduce((sum, el) => sum + el.offsetWidth, 0);
      const minGaps = (items.length - 1) * (parseFloat(getComputedStyle(text).columnGap) || 0);
      const barStyle = getComputedStyle(bar);
      const avail = bar.clientWidth - parseFloat(barStyle.paddingLeft) - parseFloat(barStyle.paddingRight);
      if (used + minGaps > avail && used > 0) {
        const current = parseFloat(getComputedStyle(text).fontSize);
        text.style.fontSize = `${Math.floor(current * ((avail - minGaps) / used) * 0.98)}px`;
      }
      body.style.paddingBottom = `${bar.offsetHeight}px`;
    };

    fit();
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };
    window.addEventListener('resize', onResize);
    document.fonts?.ready.then(fit).catch(() => undefined);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      body.style.paddingBottom = prevPadding;
    };
  }, []);

  return (
    <div ref={barRef} className="sdg-strip" dir="ltr">
      <span className="sr-only">FROM SD GENESIS</span>
      <p ref={textRef} className="sdg-strip__text sdg-wave sdg-wave--bright" aria-hidden>
        {WORDS.flatMap((word, w) => [
          ...(w > 0 ? [<span key={`g${w}`} className="sdg-strip__gap" />] : []),
          ...Array.from(word).map((ch, i) => (
            <span key={`${w}-${i}`} className="sdg-wave__ch" style={{ '--i': LAST - (OFFSETS[w] + i) } as CSSProperties}>
              {ch}
            </span>
          )),
        ])}
      </p>
    </div>
  );
}
