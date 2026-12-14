import { db } from './db';
import { C, list, type DonorDoc } from './models';
import { computeRings } from './rings';
import { availabilityOf, type AvailabilityState } from './deferral';
import { publicDisplayName } from './phone';
import type { StateOption } from './data';
import { distanceKm, distanceLabel, GEO_FRESH_MS, type GeoPoint } from './geo';

export type PublicDonor = {
  id: string;
  displayName: string;
  bloodType: string;
  stateCode: string;
  stateName: string;
  city: string;
  status: AvailabilityState;
  availableFrom: string | null;
  ring: number;
  /** المسافة التقريبية من المريض (إن شارك الباحث موقعه ووافق المتبرع على تحديث موقعه) */
  distance: string | null;
};

const STATUS_ORDER: Record<AvailabilityState, number> = { available: 0, awaiting: 1, resting: 2 };
const RESULT_LIMIT = 120;

export async function searchDonors(params: {
  states: StateOption[];
  origin: string;
  bloodType: string;
  ring: number;
  near?: GeoPoint | null;
  /** محلية المريض: متبرعو المحلية نفسها يظهرون أولاً */
  area?: string;
  /** المستوى الأول من البحث التدريجي: متبرعو المدينة/المحلية نفسها فقط */
  onlyArea?: boolean;
}): Promise<{ donors: PublicDonor[]; available: number; unavailable: number }> {
  const rings = computeRings(params.states, params.origin);
  const activeCodes = new Set(params.states.filter((s) => s.active).map((s) => s.code));
  const onlyArea = Boolean(params.onlyArea && params.area);
  const codes = onlyArea
    ? (activeCodes.has(params.origin) ? [params.origin] : [])
    : [...rings.entries()].filter(([c, r]) => r <= params.ring && activeCodes.has(c)).map(([c]) => c);
  if (codes.length === 0) return { donors: [], available: 0, unavailable: 0 };

  // استعلام لكل ولاية بمطابقة تامة (فصيلة + ولاية): لا يحتاج فهارس مركّبة في Firestore
  const fs = await db();
  const perState = await Promise.all(
    codes.map((code) => {
      const q = fs.collection(C.donors).where('bloodType', '==', params.bloodType).where('stateCode', '==', code);
      // مساواة فقط (بلا ترتيب): لا يحتاج فهرساً مركّباً
      return list<DonorDoc>((onlyArea ? q.where('city', '==', params.area) : q).limit(RESULT_LIMIT * 2));
    }),
  );
  const rows = perState.flat().filter((d) => d.visible && !d.suspended && d.showPhone);

  const now = new Date();
  const km = (d: DonorDoc): number | null => {
    if (!params.near || !d.locationConsent || !d.geo || !d.geoAt) return null;
    if (now.getTime() - new Date(d.geoAt).getTime() > GEO_FRESH_MS) return null;
    return distanceKm(params.near, d.geo);
  };
  const names = new Map(params.states.map((s) => [s.code, s.nameAr]));
  const donors = rows
    .map((d) => {
      const status = availabilityOf({ unavailableUntil: d.unavailableUntil, awaitingConfirm: d.awaitingConfirm }, now);
      return {
        id: String(d._id),
        displayName: publicDisplayName(d.fullName),
        bloodType: d.bloodType,
        stateCode: d.stateCode,
        stateName: names.get(d.stateCode) ?? d.stateCode,
        city: d.city,
        status,
        availableFrom: status === 'resting' && d.unavailableUntil ? new Date(d.unavailableUntil).toISOString() : null,
        ring: rings.get(d.stateCode) ?? 4,
        _confirmed: d.lastConfirmedAt ? new Date(d.lastConfirmedAt).getTime() : 0,
        _km: km(d),
      };
    })
    .sort(
      (a, b) =>
        STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
        (params.area ? Number(b.city === params.area && b.stateCode === params.origin) - Number(a.city === params.area && a.stateCode === params.origin) : 0) ||
        // الأقرب للمريض أولاً حين تتوفر المسافة، ثم الولاية الأقرب
        (params.near ? (a._km ?? Infinity) - (b._km ?? Infinity) : 0) ||
        a.ring - b.ring ||
        b._confirmed - a._confirmed,
    )
    .slice(0, RESULT_LIMIT)
    .map(({ _confirmed, _km, ...rest }) => ({ ...rest, distance: _km === null ? null : distanceLabel(_km) }));

  const available = donors.filter((d) => d.status === 'available').length;
  return { donors, available, unavailable: donors.length - available };
}
