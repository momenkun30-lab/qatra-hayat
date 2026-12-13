import { db } from './db';
import { Donation, Donor } from './models';
import { BLOOD_TYPES } from './constants';
import { publicDisplayName } from './phone';

/**
 * إحصائيات الصفحة الرئيسية — من قاعدة البيانات الفعلية فقط، بلا أي أرقام ثابتة.
 * - لوحة الأكثر تبرعاً: التبرعات «المؤكدة» فقط (المعلّقة والمرفوضة لا تُحتسب)،
 *   ولا يظهر اسم المتبرع إلا بموافقته الصريحة (showOnLeaderboard)، والموقوفون مستبعدون.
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
    await db();
    const rows = await Donation.aggregate<{
      count: number;
      reachedAt: Date;
      donor: { fullName: string; bloodType: string; showOnLeaderboard?: boolean };
    }>([
      { $match: { status: 'confirmed' } },
      { $group: { _id: '$donorId', count: { $sum: 1 }, reachedAt: { $max: '$donatedAt' } } },
      { $lookup: { from: 'donors', localField: '_id', foreignField: '_id', as: 'donor' } },
      { $unwind: '$donor' },
      { $match: { 'donor.suspended': { $ne: true } } },
      // الأكثر تبرعاً أولاً؛ وعند التساوي: من وصل إلى هذا العدد أولاً
      { $sort: { count: -1, reachedAt: 1 } },
      { $limit: limit },
      { $project: { _id: 0, count: 1, reachedAt: 1, 'donor.fullName': 1, 'donor.bloodType': 1, 'donor.showOnLeaderboard': 1 } },
    ]);
    return rows.map((r, i) => {
      const shown = r.donor.showOnLeaderboard === true;
      return {
        rank: i + 1,
        name: shown ? publicDisplayName(r.donor.fullName) : null,
        bloodType: shown ? r.donor.bloodType : null,
        count: r.count,
      };
    });
  } catch {
    return null;
  }
}

export async function getBloodStats(): Promise<{ total: number; types: BloodStat[] } | null> {
  try {
    await db();
    const rows = await Donor.aggregate<{ _id: string; n: number }>([
      { $match: { suspended: { $ne: true } } },
      { $group: { _id: '$bloodType', n: { $sum: 1 } } },
    ]);
    const map = new Map<string, number>(rows.map((r) => [r._id, r.n]));
    const types = BLOOD_TYPES.map((type) => ({ type, count: map.get(type) ?? 0 }));
    return { total: types.reduce((s, t) => s + t.count, 0), types };
  } catch {
    return null;
  }
}
