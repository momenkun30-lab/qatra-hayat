import { db } from './db';
import { C, list, type DonorDoc } from './models';
import { BLOOD_TYPES } from './constants';
import { publicDisplayName } from './phone';

/**
 * إحصائيات الصفحة الرئيسية — من قاعدة البيانات الفعلية فقط، بلا أي أرقام ثابتة.
 * - لوحة الأكثر تبرعاً: عدّاد التبرعات «المؤكدة» لكل متبرع (يُحدَّث داخل معاملة عند تأكيد الإدارة)،
 *   ولا يظهر الاسم إلا بموافقة صريحة (showOnLeaderboard)، والموقوفون مستبعدون.
 * - فصائل الدم: عدد المتبرعين المسجلين غير الموقوفين لكل فصيلة.
 * أي خطأ في الاتصال يعيد null فتعرض الواجهة رسالة بدل أرقام غير صحيحة.
 */

export type LeaderRow = {
  rank: number;
  /** null = المتبرع لم يوافق على إظهار اسمه */
  name: string | null;
  bloodType: string | null;
  count: number;
};

export type BloodStat = { type: string; count: number };

export async function getLeaderboard(limit = 10): Promise<LeaderRow[] | null> {
  try {
    const fs = await db();
    // حقل واحد في الفلترة والترتيب: يكفيه الفهرس التلقائي
    const rows = await list<DonorDoc>(
      fs.collection(C.donors).where('confirmedDonations', '>', 0).orderBy('confirmedDonations', 'desc').limit(limit * 6),
    );
    const reached = (d: DonorDoc) => (d.lastConfirmedDonationAt ? new Date(d.lastConfirmedDonationAt).getTime() : 0);
    return rows
      .filter((d) => !d.suspended)
      // الأكثر تبرعاً أولاً؛ وعند التساوي: من وصل إلى هذا العدد أولاً
      .sort((a, b) => b.confirmedDonations - a.confirmedDonations || reached(a) - reached(b))
      .slice(0, limit)
      .map((d, i) => {
        const shown = d.showOnLeaderboard === true;
        return {
          rank: i + 1,
          name: shown ? publicDisplayName(d.fullName) : null,
          bloodType: shown ? d.bloodType : null,
          count: d.confirmedDonations,
        };
      });
  } catch {
    return null;
  }
}

export async function getBloodStats(): Promise<{ total: number; types: BloodStat[] } | null> {
  try {
    const fs = await db();
    // عدّ مباشر في Firestore (لا يقرأ المستندات نفسها)
    const types = await Promise.all(
      BLOOD_TYPES.map(async (type) => {
        const snap = await fs.collection(C.donors).where('bloodType', '==', type).where('suspended', '==', false).count().get();
        return { type, count: snap.data().count };
      }),
    );
    return { total: types.reduce((s, t) => s + t.count, 0), types };
  } catch {
    return null;
  }
}
