export type StateNode = { code: string; neighbors: string[] };

export const MAX_RING = 4;

/** يجعل خريطة التجاور متماثلة: إن كانت أ مجاورة لـ ب فـ ب مجاورة لـ أ */
export function symmetricGraph(states: StateNode[]): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  for (const s of states) graph.set(s.code, new Set());
  for (const s of states) {
    for (const n of s.neighbors) {
      if (!graph.has(n) || n === s.code) continue;
      graph.get(s.code)!.add(n);
      graph.get(n)!.add(s.code);
    }
  }
  return graph;
}

/**
 * يقسّم الولايات إلى حلقات حول ولاية البداية:
 * 1 = نفس الولاية، 2 = المجاورة، 3 = جيران الجيران، 4 = كل ما تبقى.
 */
export function computeRings(states: StateNode[], origin: string): Map<string, number> {
  const graph = symmetricGraph(states);
  const ring = new Map<string, number>();
  if (!graph.has(origin)) return ring;
  ring.set(origin, 1);
  let frontier = [origin];
  for (const level of [2, 3]) {
    const next: string[] = [];
    for (const code of frontier) {
      for (const n of graph.get(code) ?? []) {
        if (!ring.has(n)) {
          ring.set(n, level);
          next.push(n);
        }
      }
    }
    frontier = next;
  }
  for (const s of states) if (!ring.has(s.code)) ring.set(s.code, 4);
  return ring;
}

/** كل الولايات حتى الحلقة المطلوبة (تراكمياً) */
export function statesUpToRing(states: StateNode[], origin: string, maxRing: number): string[] {
  const rings = computeRings(states, origin);
  return [...rings.entries()].filter(([, r]) => r <= maxRing).map(([code]) => code);
}

export function clampRing(value: unknown): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) return 1;
  return Math.min(n, MAX_RING);
}
