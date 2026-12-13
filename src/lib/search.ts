import { db } from './db';
import { C, list, type DonorDoc } from './models';
import { computeRings } from './rings';
import { availabilityOf, type AvailabilityState } from './deferral';
import { publicDisplayName } from './phone';
import type { StateOption } from './data';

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
};

const STATUS_ORDER: Record<AvailabilityState, number> = { available: 0, awaiting: 1, resting: 2 };
const RESULT_LIMIT = 120;

export async function searchDonors(params: {
  states: StateOption[];
  origin: string;
  bloodType: string;
  ring: number;
}): Promise<{ donors: PublicDonor[]; available: number; unavailable: number }> {
  const rings = computeRings(params.states, params.origin);
  const activeCodes = new Set(params.states.filter((s) => s.active).map((s) => s.code));
  const codes = [...rings.entries()].filter(([c, r]) => r <= params.ring && activeCodes.has(c)).map(([c]) => c);
  if (codes.length === 0) return { donors: [], available: 0, unavailable: 0 };

  // استعلام لكل ولاية بمطابقة تامة (فصيلة + ولاية): لا يحتاج فهارس مركّبة في Firestore
  const fs = await db();
  const perState = await Promise.all(
    codes.map((code) =>
      list<DonorDoc>(fs.collection(C.donors).where('bloodType', '==', params.bloodType).where('stateCode', '==', code).limit(RESULT_LIMIT * 2)),
    ),
  );
  const rows = perState.flat().filter((d) => d.visible && !d.suspended && d.showPhone);

  const now = new Date();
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
      };
    })
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.ring - b.ring || b._confirmed - a._confirmed)
    .slice(0, RESULT_LIMIT)
    .map(({ _confirmed, ...rest }) => rest);

  const available = donors.filter((d) => d.status === 'available').length;
  return { donors, available, unavailable: donors.length - available };
}
