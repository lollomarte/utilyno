"use server";

import { createServiceClient as admin } from "@/lib/supabase/service";
import { getEligiblePlayers } from "@/lib/pdo/players";
import { selfToThird } from "@/lib/pdo/self";
import { BLOCK_SELF_VOTE, CATEGORIES, CLOSES_AT, EDITION, type Picks } from "@/lib/pdo/config";

export async function submitBallot(token: string, picks: Picks): Promise<{ ok: boolean; error?: string }> {
  if (CLOSES_AT && Date.now() > new Date(CLOSES_AT).getTime()) {
    return { ok: false, error: "Le votazioni sono chiuse." };
  }

  const db = admin();
  const { data: voter } = await db
    .from("pdo_voters")
    .select("id, player_id")
    .eq("token", token)
    .eq("edition", EDITION)
    .maybeSingle();
  if (!voter) return { ok: false, error: "Link non valido." };

  // Si ricostruisce la scheda da zero: solo categorie note, 3 scelte, id esistenti e senza doppioni.
  const valid = new Set((await getEligiblePlayers()).map((p) => p.id));
  const clean: Picks = {};
  for (const c of CATEGORIES) {
    const raw = Array.isArray(picks?.[c.key]) ? picks[c.key].slice(0, 3) : [];
    const seen = new Set<string>();
    const row = [0, 1, 2].map((i) => {
      const id = raw[i];
      if (!id || typeof id !== "string" || !valid.has(id) || seen.has(id)) return null;
      if (BLOCK_SELF_VOTE && id === voter.player_id) return null;
      seen.add(id);
      return id;
    });
    clean[c.key] = selfToThird(row, voter.player_id);
  }

  const now = new Date().toISOString();
  const { error } = await db
    .from("pdo_ballots")
    .upsert({ voter_id: voter.id, picks: clean, updated_at: now });
  if (error) return { ok: false, error: "Salvataggio non riuscito, riprova." };
  await db.from("pdo_voters").update({ voted_at: now }).eq("id", voter.id);
  return { ok: true };
}
