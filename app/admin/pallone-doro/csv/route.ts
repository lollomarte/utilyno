import { createServiceClient as admin } from "@/lib/supabase/service";
import { getEligiblePlayers } from "@/lib/pdo/players";
import { isPdoAdmin } from "@/lib/pdo/auth";
import { tally } from "@/lib/pdo/tally";
import { applySelfRule } from "@/lib/pdo/self";
import { CATEGORIES, EDITION, type Picks } from "@/lib/pdo/config";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isPdoAdmin())) return new Response("Not found", { status: 404 });

  const db = admin();
  const players = await getEligiblePlayers();
  const name = new Map(players.map((p) => [p.id, p.name]));
  const { data: voters } = await db.from("pdo_voters").select("id, player_id").eq("edition", EDITION);
  const { data: ballots } = await db.from("pdo_ballots").select("picks, voter_id").in("voter_id", (voters ?? []).map((v) => v.id));
  const selfOf = new Map((voters ?? []).map((v) => [v.id, v.player_id]));
  const T = tally((ballots ?? []).map((b) => applySelfRule(b.picks as Picks, selfOf.get(b.voter_id))));

  const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [["Categoria", "Posizione", "Giocatore", "Punti", "Prime scelte", "Seconde scelte", "Terze scelte"].map(q).join(";")];
  for (const c of CATEGORIES)
    (T[c.key] ?? []).forEach((r, i) =>
      lines.push([c.title, i + 1, name.get(r.id) ?? "?", r.pts, r.n[0], r.n[1], r.n[2]].map(q).join(";")),
    );

  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="pippi-awards-${EDITION}.csv"`,
      "cache-control": "no-store",
    },
  });
}
