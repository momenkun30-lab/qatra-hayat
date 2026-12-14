import type { DocumentSnapshot, Query, QuerySnapshot } from 'firebase-admin/firestore';
import type { DonationType } from './constants';

/**
 * بنية قاعدة البيانات في Firestore (كل الوصول من الخادم فقط).
 *
 * users/{uid}            حساب Google (المعرّف = معرّف Firebase Auth)
 * donors/{uid}           ملف المتبرع — متبرع واحد لكل حساب (نفس المعرّف)
 * phones/{+249...}       يضمن ألا يُسجَّل الرقم لأكثر من متبرع
 * states/{code}          الولايات وخريطة التجاور
 * bloodTypes/{code}      فصائل الدم
 * reports/{donor_hash}   البلاغات — بلاغ واحد لكل جهاز على نفس المتبرع
 * donations/{auto}       سجل التبرعات (بانتظار التأكيد / مؤكد / مرفوض)
 * quotes/{id}            النصوص الملهمة الموثقة
 * auditLogs/{auto}       سجل عمليات الإدارة
 * rateLimits/{ipHash}    حد كشف الأرقام لكل جهاز في الساعة
 * bloodRequests/{auto}   طلبات الدم (تراجعها الإدارة قبل نشرها وإشعار المتبرعين)
 * requestResponses/{requestId__donorUid}  استجابة متبرع لطلب (رقمه يظهر لصاحب الطلب بموافقته)
 * pushSubscriptions/{hash}  اشتراكات إشعارات الهاتف لكل جهاز
 * meta/seed              علامة اكتمال البيانات المرجعية
 */
export const C = {
  users: 'users',
  donors: 'donors',
  phones: 'phones',
  states: 'states',
  bloodTypes: 'bloodTypes',
  reports: 'reports',
  donations: 'donations',
  quotes: 'quotes',
  audit: 'auditLogs',
  rate: 'rateLimits',
  requests: 'bloodRequests',
  responses: 'requestResponses',
  pushSubs: 'pushSubscriptions',
  meta: 'meta',
} as const;

export type Role = 'user' | 'admin';

export type UserDoc = {
  _id: string;
  email: string;
  name: string;
  image: string;
  role: Role;
  banned: boolean;
  createdAt: Date;
  lastLoginAt: Date;
};

export type DonorDoc = {
  _id: string;
  userId: string;
  fullName: string;
  bloodType: string;
  phone: string;
  /** رقم التواصل الثاني (إجباري للتسجيلات الجديدة) */
  phone2?: string;
  /** بريد التواصل — يظهر للباحث مع الرقمين */
  email?: string;
  stateCode: string;
  city: string;
  sex: 'male' | 'female';
  showPhone: boolean;
  /** موافقة صريحة على الظهور في لوحة الأكثر تبرعاً (مغلقة افتراضياً) */
  showOnLeaderboard: boolean;
  /** العمر عند آخر حفظ (18–65) وتاريخه؛ لا يظهر للباحثين */
  age?: number;
  ageAt?: Date | null;
  /** إقرار المتبرع بعدم وجود مرض مزمن (شرط للتسجيل) */
  hasChronicDisease?: false;
  /** موافقة على تحديث الموقع تلقائياً لترتيب الأقرب للمريض */
  locationConsent?: boolean;
  /** موقع تقريبي (~1 كم) لا يُعرض لأحد */
  geo?: { lat: number; lng: number } | null;
  geoAt?: Date | null;
  phoneConsentAt: Date;
  visible: boolean;
  suspended: boolean;
  suspendedReason: string;
  lastDonationAt: Date | null;
  lastDonationType: DonationType | null;
  unavailableUntil: Date | null;
  awaitingConfirm: boolean;
  availableNotifiedAt: Date | null;
  lastConfirmedAt: Date;
  /** عدد التبرعات المؤكدة من الإدارة — يُحدَّث داخل معاملة عند التأكيد */
  confirmedDonations: number;
  lastConfirmedDonationAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type StateDoc = { _id: string; code: string; nameAr: string; nameEn: string; neighbors: string[]; active: boolean; order: number };
export type BloodTypeDoc = { _id: string; code: string; note: string; active: boolean; order: number };
export type ReportDoc = {
  _id: string;
  donorId: string;
  reason: string;
  note: string;
  reporterHash: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: Date;
};
export type DonationDoc = {
  _id: string;
  donorId: string;
  type: DonationType;
  donatedAt: Date;
  status: 'pending' | 'confirmed' | 'rejected';
  reviewedAt: Date | null;
  reviewedBy: string;
  createdAt: Date;
};
export type QuoteDoc = { _id: string; text: string; kind: string; source: string; placements: string[]; active: boolean; createdAt: Date };
export type RequestStatus = 'pending' | 'open' | 'rejected' | 'fulfilled' | 'cancelled' | 'expired';
export type BloodRequestDoc = {
  _id: string;
  requesterUid: string;
  requesterName: string;
  bloodType: string;
  stateCode: string;
  /** المدينة / المحلية (من القائمة المعتمدة) */
  city?: string;
  units: number;
  facility: string;
  facilityAddress: string;
  mapsUrl: string;
  note: string;
  urgency: 'urgent' | 'normal';
  status: RequestStatus;
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: Date | null;
  expiresAt: Date | null;
  closedAt: Date | null;
  /** عدد الإشعارات التي أُرسلت عند الموافقة */
  notified: number;
  /** عدد المتبرعين الذين استجابوا */
  responders: number;
  createdAt: Date;
};
export type ResponseDoc = {
  _id: string;
  requestId: string;
  donorUid: string;
  donorName: string;
  bloodType: string;
  phone: string;
  phone2?: string;
  createdAt: Date;
};
export type PushSubDoc = { _id: string; uid: string; endpoint: string; p256dh: string; auth: string; createdAt: Date };
export type AuditDoc = { _id: string; adminEmail: string; action: string; target: string; createdAt: Date };

/** يحوّل طوابع Firestore الزمنية إلى Date بشكل متداخل */
function revive(v: unknown): unknown {
  if (v && typeof v === 'object') {
    if (typeof (v as { toDate?: unknown }).toDate === 'function') return (v as { toDate: () => Date }).toDate();
    if (Array.isArray(v)) return v.map(revive);
    if (Object.getPrototypeOf(v) === Object.prototype) {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, revive(x)]));
    }
  }
  return v;
}

export function fromSnap<T extends { _id: string }>(snap: DocumentSnapshot): T | null {
  if (!snap.exists) return null;
  return { ...(revive(snap.data()) as Omit<T, '_id'>), _id: snap.id } as T;
}

export function fromQuery<T extends { _id: string }>(snap: QuerySnapshot): T[] {
  return snap.docs.map((d) => ({ ...(revive(d.data()) as Omit<T, '_id'>), _id: d.id }) as T);
}

export async function list<T extends { _id: string }>(q: Query): Promise<T[]> {
  return fromQuery<T>(await q.get());
}

