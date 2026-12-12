import { db } from './db';
import { BloodTypeModel, Quote, State, type QuoteDoc, type StateDoc } from './models';
import type { QuotePlacement } from './constants';

export type StateOption = { code: string; nameAr: string; neighbors: string[]; active: boolean };

export async function getStates(includeInactive = false): Promise<StateOption[]> {
  await db();
  const rows = await State.find(includeInactive ? {} : { active: true }).sort({ order: 1 }).lean<StateDoc[]>();
  return rows.map((s) => ({ code: s.code, nameAr: s.nameAr, neighbors: s.neighbors, active: s.active }));
}

export async function getActiveBloodTypes(): Promise<string[]> {
  await db();
  const rows = await BloodTypeModel.find({ active: true }).sort({ order: 1 }).lean();
  return rows.map((b) => b.code as string);
}

export type QuoteView = { text: string; kind: string; source: string };

export async function pickQuote(placement: QuotePlacement): Promise<QuoteView | null> {
  try {
    await db();
    const rows = await Quote.find({ active: true, placements: placement }).lean<QuoteDoc[]>();
    if (rows.length === 0) return null;
    const q = rows[Math.floor(Math.random() * rows.length)];
    return { text: q.text, kind: q.kind, source: q.source };
  } catch {
    return null;
  }
}

export async function pickQuotes(placement: QuotePlacement): Promise<QuoteView[]> {
  try {
    await db();
    const rows = await Quote.find({ active: true, placements: placement }).lean<QuoteDoc[]>();
    return rows.map((q) => ({ text: q.text, kind: q.kind, source: q.source }));
  } catch {
    return [];
  }
}

export function stateName(states: StateOption[], code: string): string {
  return states.find((s) => s.code === code)?.nameAr ?? code;
}
