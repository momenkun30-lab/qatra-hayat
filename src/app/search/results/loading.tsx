import DropMark from '@/components/DropMark';

export default function Loading() {
  return (
    <div className="container-qh py-10" role="status" aria-live="polite">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center gap-3">
          <DropMark size={34} sunClassName="qh-sun-loop" />
          <p className="text-[18px] font-semibold">جارٍ البحث عن متبرعين متاحين بالقرب منك…</p>
        </div>
        <div className="mt-8 grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="qh-skeleton h-36 rounded-card" />
          ))}
        </div>
      </div>
    </div>
  );
}
