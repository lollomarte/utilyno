import { CATEGORIES, POINTS, type Picks } from "./config";

export type Row = { id: string; pts: number; n: [number, number, number] };

// Classifica per categoria: punti, poi prime scelte, poi seconde scelte.
export function tally(ballots: Picks[]): Record<string, Row[]> {
  const out: Record<string, Row[]> = {};
  for (const c of CATEGORIES) {
    const acc = new Map<string, Row>();
    for (const b of ballots) {
      (b[c.key] ?? []).slice(0, 3).forEach((id, slot) => {
        if (!id) return;
        const r = acc.get(id) ?? { id, pts: 0, n: [0, 0, 0] as [number, number, number] };
        r.pts += POINTS[slot];
        r.n[slot] += 1;
        acc.set(id, r);
      });
    }
    out[c.key] = [...acc.values()].sort((a, b) => b.pts - a.pts || b.n[0] - a.n[0] || b.n[1] - a.n[1]);
  }
  return out;
}
