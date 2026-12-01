import type { Picks } from "./config";

// Regola autovoto: ci si può votare solo come 3ª scelta (1 punto).
// Se uno si è messo 1° o 2°, gli altri salgono di una posizione e lui passa 3°.
export function selfToThird(arr: (string | null)[], selfId: string | null | undefined): (string | null)[] {
  const a = [0, 1, 2].map((i) => arr?.[i] ?? null);
  if (!selfId || (a[0] !== selfId && a[1] !== selfId)) return a;
  const others = a.filter((id) => id && id !== selfId);
  return [others[0] ?? null, others[1] ?? null, selfId];
}

export function applySelfRule(picks: Picks, selfId: string | null | undefined): Picks {
  const out: Picks = {};
  for (const [k, arr] of Object.entries(picks ?? {})) out[k] = selfToThird(arr, selfId);
  return out;
}
