'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

/** يسجّل عامل الخدمة ويعرض تنبيهاً عند انقطاع الإنترنت */
export default function ServiceWorker() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-[15px] text-white shadow-soft">
      <WifiOff size={18} aria-hidden />
      أنت غير متصل بالإنترنت. ستظهر لك آخر نتائج محفوظة إن وُجدت.
    </div>
  );
}
