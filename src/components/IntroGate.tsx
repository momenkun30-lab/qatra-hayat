'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import Intro from './Intro';
import { CINEMA_SEEN_KEY, INTRO_SESSION_KEY, cinematicSupport, type Quality } from './cinematic/support';

type CineProps = { quality: Quality; onDone: () => void; onFail: () => void };
type Mode = 'pending' | 'none' | 'short' | 'cinema';

/** أقصى انتظار لتحميل الافتتاحية على الإنترنت الضعيف قبل الاكتفاء بالمقدمة القصيرة */
const LOAD_TIMEOUT_MS = 4000;

/**
 * يقرر نوع المقدمة:
 * - أول زيارة على جهاز قادر: الافتتاحية السينمائية ثلاثية الأبعاد (تُحمَّل عند الحاجة فقط).
 * - الزيارات التالية، تقليل الحركة، توفير البيانات، أو جهاز غير قادر: المقدمة القصيرة الحالية.
 * - داخل نفس الجلسة: لا مقدمة إطلاقاً عند التنقل بين الصفحات.
 * - ‎/?intro=cinema يعيد تشغيل الافتتاحية متى شاء الزائر.
 */
export default function IntroGate({ quote }: { quote: string }) {
  const [mode, setMode] = useState<Mode>('pending');
  const [quality, setQuality] = useState<Quality>('low');
  const [Cine, setCine] = useState<ComponentType<CineProps> | null>(null);
  const loaded = useRef(false);

  useLayoutEffect(() => {
    let sameSession = false, seen = false;
    const force = new URLSearchParams(window.location.search).get('intro') === 'cinema';
    try {
      sameSession = window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
      seen = window.localStorage.getItem(CINEMA_SEEN_KEY) === '1';
    } catch {
      /* التخزين غير متاح */
    }
    if (sameSession && !force) return setMode('none');
    if (!seen || force) {
      const support = cinematicSupport();
      if (support.ok) {
        setQuality(support.quality);
        return setMode('cinema');
      }
    }
    setMode('short');
  }, []);

  useEffect(() => {
    if (mode !== 'cinema' || loaded.current) return;
    let alive = true;
    const timer = window.setTimeout(() => {
      if (alive && !loaded.current) setMode('short');
    }, LOAD_TIMEOUT_MS);
    import('./cinematic/CinematicIntro')
      .then((m) => {
        if (!alive) return;
        loaded.current = true;
        window.clearTimeout(timer);
        setCine(() => m.default as ComponentType<CineProps>);
      })
      .catch(() => alive && setMode('short'));
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [mode]);

  // إشارة لبقية الصفحة (مثل خلفية مجرى الدم): لا تبدأ مشهداً ثلاثي الأبعاد آخر أثناء الافتتاحية السينمائية
  useEffect(() => {
    const busy = mode === 'pending' || mode === 'cinema';
    document.documentElement.toggleAttribute('data-intro-active', busy);
    window.dispatchEvent(new Event('qh:intro'));
  }, [mode]);

  if (mode === 'none') return null;
  if (mode === 'short') return <Intro quote={quote} />;
  if (mode === 'cinema' && Cine) {
    return <Cine quality={quality} onDone={() => setMode('none')} onFail={() => setMode('short')} />;
  }
  // غطاء مؤقت أثناء القرار أو تحميل الافتتاحية: يمنع ظهور الصفحة لحظة ثم اختفاءها
  return (
    <div
      aria-hidden
      data-intro-cover
      className={`qh-cover-failsafe fixed inset-0 z-[100] flex items-center justify-center transition-colors duration-500 ${mode === 'cinema' ? 'bg-[#050102]' : 'bg-paper'}`}
    >
      {mode === 'cinema' && <span className="h-3 w-3 animate-ping rounded-full bg-brand/70" />}
    </div>
  );
}
