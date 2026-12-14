'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import Intro from './Intro';
import { cinematicSupport, type Quality } from './cinematic/support';
import { useIntroStage } from './introStage';

type CineProps = { quality: Quality; onDone: () => void; onFail: () => void };
type Mode = 'pending' | 'none' | 'short' | 'cinema';

/** أقصى انتظار لتحميل الافتتاحية على الإنترنت الضعيف قبل الاكتفاء بالمقدمة القصيرة */
const LOAD_TIMEOUT_MS = 4000;

/**
 * عُرضت الافتتاحية في هذا التحميل للصفحة؟ متغير في الذاكرة فقط:
 * يعود إلى false عند كل فتح أو تحديث للموقع، فتظهر الافتتاحية في كل زيارة،
 * ولا تتكرر عند الرجوع للرئيسية من صفحة أخرى داخل الموقع نفسه.
 */
let playedThisLoad = false;

/**
 * يقرر نوع المقدمة في كل زيارة:
 * - جهاز قادر: الافتتاحية السينمائية ثلاثية الأبعاد (تُحمَّل عند الحاجة فقط).
 * - تقليل الحركة، توفير البيانات، أو جهاز غير قادر: المقدمة القصيرة.
 * - ‎/?intro=cinema يعيد تشغيل الافتتاحية متى شاء الزائر.
 * الافتتاحية تُعرض بين الشريط العلوي والشريط السفلي، فيبقيان ظاهرين أثناءها.
 */
export default function IntroGate({ quote }: { quote: string }) {
  const [mode, setMode] = useState<Mode>('pending');
  const [quality, setQuality] = useState<Quality>('low');
  const [Cine, setCine] = useState<ComponentType<CineProps> | null>(null);
  const loaded = useRef(false);
  const decided = useRef(false);

  useIntroStage(mode !== 'none');

  useLayoutEffect(() => {
    if (decided.current) return;
    decided.current = true;
    const force = new URLSearchParams(window.location.search).get('intro') === 'cinema';
    if (playedThisLoad && !force) return setMode('none');
    playedThisLoad = true;
    const support = cinematicSupport();
    if (support.ok) {
      setQuality(support.quality);
      return setMode('cinema');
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
      className={`qh-stage qh-cover-failsafe flex items-center justify-center transition-colors duration-500 ${mode === 'cinema' ? 'bg-[#050102]' : 'bg-paper'}`}
    >
      {mode === 'cinema' && <span className="h-3 w-3 animate-ping rounded-full bg-brand/70" />}
    </div>
  );
}
