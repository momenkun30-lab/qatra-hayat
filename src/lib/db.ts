import type { Firestore } from 'firebase-admin/firestore';
import { firestore } from './firebase-admin';
import { ensureSeed } from './seed';

const g = globalThis as unknown as { __qhSeed?: Promise<void> | null };

/** يعيد Firestore بعد التأكد (مرة واحدة لكل نسخة خادم) من وجود البيانات المرجعية */
export async function db(): Promise<Firestore> {
  const fs = firestore();
  if (!g.__qhSeed) {
    g.__qhSeed = ensureSeed(fs).catch((e) => {
      g.__qhSeed = null;
      throw e;
    });
  }
  await g.__qhSeed;
  return fs;
}
