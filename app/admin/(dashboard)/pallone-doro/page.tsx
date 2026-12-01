import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServiceClient as admin } from "@/lib/supabase/service";
import { getEligiblePlayers } from "@/lib/pdo/players";
import { isPdoAdmin } from "@/lib/pdo/auth";
import { tally } from "@/lib/pdo/tally";
import { applySelfRule } from "@/lib/pdo/self";
import { CATEGORIES, CLOSES_AT, CLOSES_LABEL, EDITION, type Picks } from "@/lib/pdo/config";
import "../../../pallone-doro/pdo.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin Pippi Awards", robots: { index: false, follow: false } };

async function generate() {
  "use server";
  if (!(await isPdoAdmin())) return;
  const db = admin();
  const ps = await getEligiblePlayers();
  const { data: have } = await db.from("pdo_voters").select("player_id").eq("edition", EDITION);
  const done = new Set((have ?? []).map((v) => v.player_id));
  const rows = ps
    .filter((p) => !done.has(p.id))
    .map((p) => ({ edition: EDITION, player_id: p.id, token: crypto.randomUUID().replace(/-/g, "") }));
  if (rows.length) await db.from("pdo_voters").insert(rows);
  revalidatePath("/admin/pallone-doro");
}

export default async function Page() {
  if (!(await isPdoAdmin())) notFound();

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const site = `${proto}://${host}`;

  const db = admin();
  const players = await getEligiblePlayers();
  const byId = new Map(players.map((p) => [p.id, p]));
  const name = (id: string) => byId.get(id)?.name ?? "?";

  const { data: voters } = await db.from("pdo_voters").select("id, player_id, token, voted_at").eq("edition", EDITION);
  const { data: ballots } = await db
    .from("pdo_ballots")
    .select("picks, voter_id")
    .in("voter_id", (voters ?? []).map((v) => v.id));
  const selfOf = new Map((voters ?? []).map((v) => [v.id, v.player_id]));
  const T = tally((ballots ?? []).map((b) => applySelfRule(b.picks as Picks, selfOf.get(b.voter_id))));

  const rows = (voters ?? [])
    .map((v) => ({
      ...v,
      name: name(v.player_id),
      first: byId.get(v.player_id)?.first || name(v.player_id),
      url: `${site}/pallone-doro/${v.token}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "it"));
  const voted = rows.filter((r) => r.voted_at).length;
  const missing = players.filter((p) => !(voters ?? []).some((v) => v.player_id === p.id)).length;
  const top = (k: string, n: number) => {
    const r = T[k]?.[n];
    return r ? name(r.id) : "da assegnare";
  };

  return (
    <div className="pdo pdo-adm">
      <header className="pdo-head">
        <div className="pdo-eyebrow">Admin · Edizione {EDITION}</div>
        <h1>Pippi Awards</h1>
      </header>

      <section className="pdo-card">
        <h2>Link personali</h2>
        <p className="pdo-note">
          {CLOSES_AT ? (Date.now() > new Date(CLOSES_AT).getTime() ? `Votazioni chiuse dal ${CLOSES_LABEL}. ` : `Votazioni aperte fino al ${CLOSES_LABEL}. `) : ""}
          {voted} schede ricevute su {rows.length} link.
          {missing > 0 ? ` ${missing} giocatori senza link.` : ""} Il pulsante crea solo i link mancanti e non tocca quelli esistenti.
        </p>
        <form action={generate}>
          <button className="pdo-btn primary" type="submit" disabled={missing === 0}>
            Genera i link mancanti
          </button>
        </form>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Giocatore</th>
                <th>Stato</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.name}</td>
                  <td className={r.voted_at ? "ok" : "ko"}>{r.voted_at ? "Ha votato" : "Manca"}</td>
                  <td>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Ciao ${r.first}, vota i Pippi Awards del Calciotto: ${r.url}\nSi vota fino al ${CLOSES_LABEL}. Il link è solo tuo, non girarlo.`)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      WhatsApp
                    </a>
                    <span className="url">{r.url}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pdo-pitch">
        <div className="pdo-eyebrow">Top 8 · 3-3-1</div>
        <div className="pdo-pline"><div><small>Attaccante</small>{top("att", 0)}</div></div>
        <div className="pdo-pline"><div><small>Ala</small>{top("ala", 0)}</div><div><small>Centrocampista</small>{top("cc", 0)}</div><div><small>Ala</small>{top("ala", 1)}</div></div>
        <div className="pdo-pline"><div><small>Terzino</small>{top("ter", 0)}</div><div><small>Difensore</small>{top("dc", 0)}</div><div><small>Terzino</small>{top("ter", 1)}</div></div>
        <div className="pdo-pline"><div><small>Portiere</small>{top("por", 0)}</div></div>
      </section>

      {CATEGORIES.map((c) => {
        const r = T[c.key] ?? [];
        const max = r[0]?.pts || 1;
        return (
          <section key={c.key} className="pdo-card">
            <h3>{c.title}</h3>
            {r.length === 0 && <p className="pdo-note">Nessun voto.</p>}
            <div className="pdo-res">
              {r.slice(0, 6).map((x, i) => (
                <div key={x.id} className={`pdo-rr ${i < c.prizes ? "win" : ""}`}>
                  <span>{i + 1}</span>
                  <span className="nm">{name(x.id)} <small className="pdo-note">{x.n.join("·")}</small></span>
                  <span className="pt">{x.pts}</span>
                  <span />
                  <span className="bar"><i style={{ width: `${Math.round((x.pts / max) * 100)}%` }} /></span>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <a className="pdo-btn gold" href="/admin/pallone-doro/csv">Scarica CSV</a>
      <p className="pdo-note">I numeri accanto ai nomi sono quante volte è stato scelto come 1ª·2ª·3ª.</p>
    </div>
  );
}
