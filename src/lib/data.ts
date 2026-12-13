import { db } from './db';
import { C, list, type BloodTypeDoc, type QuoteDoc, type StateDoc } from './models';
import type { QuotePlacement } from './constants';

export type StateOption = { code: string; nameAr: string; neighbors: string[]; active: boolean };

export async function getStates(includeInactive = false): Promise<StateOption[]> {
  const fs = await db();
  const rows = (await list<StateDoc>(fs.collection(C.states))).sort((a, b) => a.order - b.order);
  return rows
    .filter((s) => includeInactive || s.active)
    .map((s) => ({ code: s.code, nameAr: s.nameAr, neighbors: s.neighbors ?? [], active: s.active }));
}

export async function getActiveBloodTypes(): Promise<string[]> {
  const fs = await db();
  const rows = (await list<BloodTypeDoc>(fs.collection(C.bloodTypes))).sort((a, b) => a.order - b.order);
  return rows.filter((b) => b.active).map((b) => b.code);
}

export type QuoteView = { text: string; kind: string; source: string };

async function quotesFor(placement: QuotePlacement): Promise<QuoteDoc[]> {
  const fs = await db();
  const rows = await list<QuoteDoc>(fs.collection(C.quotes).where('active', '==', true));
  return rows.filter((q) => (q.placements ?? []).includes(placement));
}

export async function pickQuote(placement: QuotePlacement): Promise<QuoteView | null> {
  try {
    const rows = await quotesFor(placement);
    if (rows.length === 0) return null;
    const q = rows[Math.floor(Math.random() * rows.length)];
    return { text: q.text, kind: q.kind, source: q.source ?? '' };
  } catch {
    return null;
  }
}

export async function pickQuotes(placement: QuotePlacement): Promise<QuoteView[]> {
  try {
    return (await quotesFor(placement)).map((q) => ({ text: q.text, kind: q.kind, source: q.source ?? '' }));
  } catch {
    return [];
  }
}

export function stateName(states: StateOption[], code: string): string {
  return states.find((s) => s.code === code)?.nameAr ?? code;
}
