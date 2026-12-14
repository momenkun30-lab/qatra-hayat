import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { C, list, type BloodRequestDoc, type DonorDoc, type PushSubDoc } from './models';
import { isAvailableNow } from './admin-data';
import { pushEnabled, sendPush } from './push';
import { unitsLabel } from './format';

/** مدة بقاء الطلب مفتوحاً بعد الموافقة عليه */
export const REQUEST_TTL_HOURS = 72;
/** حدود منع الإساءة لكل مستخدم */
export const MAX_ACTIVE_PER_USER = 3;
export const MAX_PER_DAY = 3;
/** أقصى عدد إشعارات لكل طلب */
const MAX_NOTIFY = 300;

export const URGENCY = { urgent: 'عاجل', normal: 'عادي' } as const;
export const REQUEST_STATUS = {
  pending: 'بانتظار مراجعة الإدارة',
  open: 'مفتوح',
  rejected: 'مرفوض',
  fulfilled: 'تم توفير الدم',
  cancelled: 'ملغى',
  expired: 'انتهت مدته',
} as const;

/**
 * توافق الدم (كريات حمراء): من يستطيع التبرع لمن يحتاج فصيلة معينة.
 * الإشعارات تذهب لنفس الفصيلة فقط، لكن يُسمح للفصائل المتوافقة بالاستجابة؛ والقرار الطبي للمستشفى.
 */
const COMPAT: Record<string, string[]> = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
};
export function canDonateTo(donorType: string, neededType: string): boolean {
  return (COMPAT[neededType] ?? [neededType]).includes(donorType);
}

export function isOpen(r: BloodRequestDoc, now = new Date()): boolean {
  return r.status === 'open' && (!r.expiresAt || new Date(r.expiresAt).getTime() > now.getTime());
}

/** رابط الخرائط: رابط صاحب الطلب إن وُجد، وإلا بحث في خرائط Google باسم المنشأة والولاية */
export function directionsUrl(r: Pick<BloodRequestDoc, 'mapsUrl' | 'facility' | 'facilityAddress'>, stateName: string): string {
  if (r.mapsUrl) return r.mapsUrl;
  const q = [r.facility, r.facilityAddress, (r as { city?: string }).city, stateName, 'السودان'].filter(Boolean).join('، ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** نص النداء القصير (الإشعارات والمشاركة): الفصيلة · الولاية · المدينة · المستشفى */
export function requestCallText(r: Pick<BloodRequestDoc, 'bloodType' | 'city' | 'facility' | 'units'>, stateName: string): string {
  const where = r.city ? `في ولاية ${stateName} - مدينة ${r.city}` : `في ولاية ${stateName}`;
  return `نداء عاجل للتبرع بالدم: مطلوب متبرع بفصيلة ${r.bloodType} ${where}، ${r.facility}. مطلوب ${unitsLabel(r.units)}. للتواصل: افتح الطلب في قطرة حياة.`;
}

export function subId(endpoint: string): string {
  return createHash('sha256').update(endpoint).digest('hex').slice(0, 40);
}

/** المتبرعون المطابقون: نفس الفصيلة والولاية، ظاهرون وغير موقوفين ومتاحون الآن (وليسوا صاحب الطلب) */
export async function matchingDonors(fs: Firestore, r: BloodRequestDoc): Promise<DonorDoc[]> {
  const now = new Date();
  const rows = await list<DonorDoc>(fs.collection(C.donors).where('bloodType', '==', r.bloodType).where('stateCode', '==', r.stateCode));
  return rows.filter((d) => d.visible && !d.suspended && d._id !== r.requesterUid && isAvailableNow(d, now));
}

/** يرسل الإشعارات للمتبرعين المطابقين ويحذف الاشتراكات المنتهية. يعيد عدد الإشعارات التي وصلت */
export async function notifyMatches(fs: Firestore, r: BloodRequestDoc, stateName: string): Promise<number> {
  if (!pushEnabled()) return 0;
  const donors = await matchingDonors(fs, r);
  const uids = donors.map((d) => d._id);
  const subs: PushSubDoc[] = [];
  // استعلام «in» بحد 30 معرّفاً لكل دفعة، بمطابقة تامة فلا يحتاج فهارس مركّبة
  for (let i = 0; i < uids.length && subs.length < MAX_NOTIFY; i += 30) {
    subs.push(...(await list<PushSubDoc>(fs.collection(C.pushSubs).where('uid', 'in', uids.slice(i, i + 30)))));
  }
  const payload = {
    title: `${r.urgency === 'urgent' ? 'طلب دم عاجل' : 'طلب دم'}: ${r.bloodType}`,
    body: requestCallText(r, stateName),
    url: `/requests/${r._id}`,
    tag: `req-${r._id}`,
  };
  let sent = 0;
  const targets = subs.slice(0, MAX_NOTIFY);
  for (let i = 0; i < targets.length; i += 20) {
    const batch = targets.slice(i, i + 20);
    const results = await Promise.all(batch.map((s) => sendPush(s, payload)));
    for (let j = 0; j < batch.length; j++) {
      if (results[j].ok) sent++;
      else if (results[j].gone) await fs.collection(C.pushSubs).doc(batch[j]._id).delete().catch(() => undefined);
    }
  }
  return sent;
}
