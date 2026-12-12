import type { DonationType } from './constants';

export type Sex = 'male' | 'female';
const DAY = 24 * 60 * 60 * 1000;

/**
 * الحد الأدنى بالأيام قبل التبرع التالي.
 * المصادر: WHO (12 أسبوعاً للرجال، 16 للنساء في الدم الكامل)، JPAC UK (أسبوعان للفصادة، 26 أسبوعاً للكريات المزدوجة).
 * القرار الطبي النهائي دائماً لبنك الدم.
 */
export function minDeferralDays(type: DonationType, sex: Sex): number {
  switch (type) {
    case 'whole_blood':
      return sex === 'female' ? 112 : 84;
    case 'platelets':
    case 'plasma':
      return 14;
    case 'double_red':
      return 182;
  }
}

export type DeferralInput = {
  donatedAt: Date;
  type: DonationType;
  sex: Sex;
  /** تاريخ أبعد حدده بنك الدم أو الطبيب (اختياري) */
  customUntil?: Date | null;
  now?: Date;
};

export type DeferralResult = { ok: true; until: Date } | { ok: false; error: string };

export function computeUnavailableUntil(input: DeferralInput): DeferralResult {
  const now = input.now ?? new Date();
  const donated = startOfDay(input.donatedAt);
  if (Number.isNaN(donated.getTime())) return { ok: false, error: 'تاريخ التبرع غير صالح' };
  if (donated.getTime() > startOfDay(now).getTime()) return { ok: false, error: 'تاريخ التبرع لا يمكن أن يكون في المستقبل' };
  if (now.getTime() - donated.getTime() > 366 * DAY) return { ok: false, error: 'تاريخ التبرع أقدم من سنة' };

  const base = new Date(donated.getTime() + minDeferralDays(input.type, input.sex) * DAY);
  if (input.customUntil) {
    const custom = startOfDay(input.customUntil);
    if (Number.isNaN(custom.getTime())) return { ok: false, error: 'تاريخ بنك الدم غير صالح' };
    if (custom.getTime() < base.getTime()) {
      return { ok: false, error: 'لا يمكن أن يكون الموعد أقرب من الحد الأدنى الطبي لنوع التبرع' };
    }
    if (custom.getTime() - donated.getTime() > 3 * 366 * DAY) return { ok: false, error: 'الموعد بعيد جداً' };
    return { ok: true, until: custom };
  }
  return { ok: true, until: base };
}

export type AvailabilityState = 'available' | 'resting' | 'awaiting';

export function availabilityOf(
  d: { unavailableUntil?: Date | null; awaitingConfirm?: boolean },
  now: Date = new Date(),
): AvailabilityState {
  if (d.unavailableUntil && d.unavailableUntil.getTime() > now.getTime()) return 'resting';
  if (d.awaitingConfirm) return 'awaiting';
  return 'available';
}

export function daysUntil(date: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((startOfDay(date).getTime() - startOfDay(now).getTime()) / DAY));
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
}
