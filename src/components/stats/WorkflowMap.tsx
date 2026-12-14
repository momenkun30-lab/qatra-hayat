'use client';

import { useEffect, useRef, useState } from 'react';
import { BellRing, CalendarCheck, ClipboardPlus, Droplets, HandHeart, Hospital, Network, PhoneCall, Search, ShieldCheck, UserPlus } from 'lucide-react';

/**
 * خريطة «كيف تعمل منصة قطرة حياة؟» — مبنية على الوظائف المنفذة فعلاً في المشروع فقط.
 * (طلبات الدم وإشعارات الهاتف والاستجابة منفذة؛ حجز الدور غير منفذ فلا يظهر.)
 */
type Actor = 'donor' | 'seeker' | 'platform';

const ACTORS: Record<Actor, string> = { donor: 'المتبرع', seeker: 'من يحتاج الدم', platform: 'المنصة' };

const STEPS: { actor: Actor; title: string; body: string; Icon: typeof UserPlus }[] = [
  { actor: 'donor', Icon: UserPlus, title: 'التسجيل بحساب Google', body: 'دخول آمن في أقل من دقيقة، دون كلمة مرور جديدة.' },
  { actor: 'donor', Icon: Droplets, title: 'فصيلة الدم والموقع', body: 'الاسم وفصيلة الدم والولاية والمدينة، ورقم الهاتف بموافقة صريحة.' },
  { actor: 'platform', Icon: ShieldCheck, title: 'الجاهزية تُدار تلقائياً', body: 'يظهر المتبرع متاحاً في البحث، ويمكنه إخفاء نفسه أو حذف حسابه في أي وقت.' },
  { actor: 'seeker', Icon: Search, title: 'البحث عن متبرع', body: 'يختار الولاية وفصيلة الدم المطلوبة، بلا حساب وبلا انتظار.' },
  { actor: 'platform', Icon: Network, title: 'المطابقة الجغرافية', body: 'نفس الفصيلة في ولايته أولاً، ثم الولايات المجاورة فالأبعد بقراره، والمتاحون في المقدمة.' },
  { actor: 'seeker', Icon: PhoneCall, title: 'التواصل المباشر', body: 'اتصال أو واتساب؛ الرقم يُكشف بضغطة ومحمي من الإساءة، مع زر للإبلاغ عن بيانات خاطئة.' },
  { actor: 'seeker', Icon: ClipboardPlus, title: 'طلب دم', body: 'ينشئ طلباً بالفصيلة وعدد الوحدات والمستشفى، وتراجعه الإدارة قبل نشره.' },
  { actor: 'platform', Icon: BellRing, title: 'إشعار المتبرعين المناسبين', body: 'بعد الموافقة يصل إشعار على الهاتف للمتبرعين المتاحين بنفس الفصيلة في الولاية ممن فعّلوا الإشعارات.' },
  { actor: 'donor', Icon: HandHeart, title: 'الاستجابة والتوجّه', body: 'يضغط «أستطيع المساعدة» فيظهر رقمه لصاحب الطلب بموافقته، ويرى طريق المستشفى على الخرائط.' },
  { actor: 'donor', Icon: Hospital, title: 'التبرع في منشأة صحية', body: 'يتم التبرع داخل المستشفى أو بنك الدم؛ المنصة وسيلة تواصل وليست بديلاً عنهما.' },
  { actor: 'platform', Icon: CalendarCheck, title: 'تسجيل التبرع وتحديث السجلات', body: 'يسجّل المتبرع تبرعه فيدخل فترة الراحة الطبية تلقائياً، ويُحتسب في اللوحة بعد تأكيده، ثم يُذكَّر ليؤكد جاهزيته من جديد.' },
];

const FILTERS: { key: 'all' | Actor; label: string }[] = [
  { key: 'all', label: 'المسار كاملاً' },
  { key: 'donor', label: 'رحلة المتبرع' },
  { key: 'seeker', label: 'رحلة من يحتاج الدم' },
  { key: 'platform', label: 'ما تقوم به المنصة' },
];

export default function WorkflowMap() {
  const [filter, setFilter] = useState<'all' | Actor>('all');
  const listRef = useRef<HTMLOListElement>(null);

  // ظهور تدريجي للمراحل عند الوصول إليها (مرة واحدة)
  useEffect(() => {
    const items = listRef.current?.querySelectorAll<HTMLElement>('[data-step]');
    if (!items?.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => (el.dataset.in = 'true'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            (e.target as HTMLElement).dataset.in = 'true';
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.15 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="sdg-flow">
      <h2 id="how" className="sdg-flow__title">كيف تعمل منصة قطرة حياة؟</h2>
      <div className="sdg-flow__filters" role="group" aria-label="اعرض مسار">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className="sdg-flow__chip"
            aria-pressed={filter === f.key}
            data-actor={f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ol ref={listRef} className="sdg-flow__list">
        {STEPS.map((s, i) => {
          const dim = filter !== 'all' && filter !== s.actor;
          return (
            <li key={s.title} data-step data-actor={s.actor} data-dim={dim} className="sdg-flow__step" style={{ ['--d' as string]: `${i * 40}ms` }}>
              <span className="sdg-flow__node" aria-hidden>
                {i + 1}
              </span>
              <div className="sdg-flow__card">
                <span className="sdg-flow__icon">
                  <s.Icon size={22} aria-hidden />
                </span>
                <div className="min-w-0">
                  <span className="sdg-flow__actor">{ACTORS[s.actor]}</span>
                  <h3 className="sdg-flow__h">{s.title}</h3>
                  <p className="sdg-flow__p">{s.body}</p>
                </div>
              </div>
              {i < STEPS.length - 1 && <span className="sdg-flow__arrow" aria-hidden />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
