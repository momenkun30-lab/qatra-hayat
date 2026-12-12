'use client';

import DropMark from '@/components/DropMark';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-qh flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <DropMark size={56} />
      <h1 className="mt-6 text-[24px] font-bold">تعذّر تحميل الصفحة</h1>
      <p className="mt-2 max-w-md text-ink-soft">
        قد يكون الاتصال بالإنترنت ضعيفاً الآن. حاول مرة أخرى بعد لحظات.
      </p>
      <button type="button" onClick={reset} className="btn-primary mt-6">
        أعد المحاولة
      </button>
    </div>
  );
}
