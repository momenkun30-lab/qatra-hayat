import { cache } from 'react';
import { db } from './db';
import { C, list, type DonorDoc, type UserDoc } from './models';

/**
 * بيانات لوحة الإدارة: تُقرأ ثم تُفلتر وتُرتب في الذاكرة.
 * هذا يجعل البحث والفلاتر تعمل دون أي فهارس مركّبة في Firestore،
 * وهو مناسب لعدة آلاف من المتبرعين (لوحة الإدارة يستخدمها المديرون فقط).
 */
export const allDonors = cache(async (): Promise<DonorDoc[]> => {
  const fs = await db();
  return list<DonorDoc>(fs.collection(C.donors));
});

export const allUsers = cache(async (): Promise<UserDoc[]> => {
  const fs = await db();
  return list<UserDoc>(fs.collection(C.users));
});

export function isAvailableNow(d: DonorDoc, now = new Date()): boolean {
  return (
    d.visible &&
    !d.suspended &&
    !d.awaitingConfirm &&
    (!d.unavailableUntil || new Date(d.unavailableUntil).getTime() <= now.getTime())
  );
}

export function countBy<T>(rows: T[], key: (r: T) => string): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
  return m;
}

export const time = (d: Date | null | undefined) => (d ? new Date(d).getTime() : 0);
