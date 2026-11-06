// Solo lato server: usa la service role.
import { createServiceClient } from "@/lib/supabase/service";
import { fetchAllPages } from "@/lib/data/pagination";
import { MIN_PRESENCES, type Role } from "./config";

export type Player = { id: string; name: string; first: string; role: Role | null };

const ROLE: Record<string, Role> = { difensore: "Dif", centrocampista: "Cen", attaccante: "Att", esterno: "Est" };

// Giocatori che ricevono il link e che compaiono nelle liste di voto:
// attivi e con almeno MIN_PRESENCES presenze (esclude doppioni e ospiti mai scesi in campo).
export async function getEligiblePlayers(): Promise<Player[]> {
  const db = createServiceClient();
  const { data, error } = await db.from("players").select("id, nome, cognome, ruolo").eq("attivo", true);
  if (error) throw error;

  const parts = await fetchAllPages<{ player_id: string }>((from, to) =>
    db.from("match_participants").select("player_id").range(from, to)
  );
  const pres = new Map<string, number>();
  for (const p of parts) pres.set(p.player_id, (pres.get(p.player_id) ?? 0) + 1);

  return (data ?? [])
    .filter((r) => (pres.get(r.id) ?? 0) >= MIN_PRESENCES)
    .map((r) => ({
      id: r.id as string,
      name: `${r.cognome} ${r.nome}`.trim(),
      first: String(r.nome ?? "").trim(),
      role: ROLE[r.ruolo as string] ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "it"));
}
