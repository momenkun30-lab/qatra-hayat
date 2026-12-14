'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// useLayoutEffect على الخادم يطبع تحذيراً؛ نستخدمه في المتصفح فقط
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * كل صفحة جديدة تُفتح من أعلاها مباشرة (بلا تمرير ناعم من الأسفل إلى الأعلى).
 * التمرير الناعم يبقى لروابط الأقسام داخل الصفحة (#...)، والرجوع/التقدم في المتصفح
 * يحتفظ بالموضع السابق كما هو.
 */
export default function RouteScrollTop() {
  const pathname = usePathname();
  const first = useRef(true);
  const historyNav = useRef(false);

  useEffect(() => {
    const onPop = () => {
      historyNav.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useIsoLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (historyNav.current) {
      historyNav.current = false;
      return;
    }
    if (window.location.hash) return;
    // «instant» يتجاوز scroll-behavior: smooth في CSS؛ ونعطّل الناعم مؤقتاً للمتصفحات الأقدم
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    requestAnimationFrame(() => {
      root.style.scrollBehavior = prev;
    });
  }, [pathname]);

  return null;
}
