import { db } from './db';
import { Donor, type DonorDoc } from './models';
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
  await db();
  const rings = computeRings(params.states, params.origin);
  const activeCodes = new Set(params.states.filter((s) => s.active).map((s) => s.code));
  const codes = [...rings.entries()].filter(([c, r]) => r <= params.ring && activeCodes.has(c)).map(([c]) => c);
  if (codes.length === 0) return { donors: [], available: 0, unavailable: 0 };

  const rows = await Donor.find({
    bloodType: params.bloodType,
    stateCode: { $in: codes },
    visible: true,
    suspended: false,
    showPhone: true,
  })
    .select('fullName bloodType stateCode city unavailableUntil awaitingConfirm lastConfirmedAt')
    .sort({ lastConfirmedAt: -1 })
    .limit(RESULT_LIMIT * 2)
    .lean<DonorDoc[]>();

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
        availableFrom: status === 'resting' && d.unavailableUntil ? d.unavailableUntil.toISOString() : null,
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
