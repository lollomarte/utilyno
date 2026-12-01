import { computeMarketValues } from "@/lib/data/market";
import { PackOpening, type PackPlayer } from "@/components/pack/PackOpening";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "Pack opening · Calciotto di Pippi" };

export default async function PackOpeningPage() {
  const values = await computeMarketValues();
  const pool: PackPlayer[] = values
    .filter((v) => v.player.attivo)
    .map((v) => ({
      id: v.player.id,
      nome: v.player.nome,
      cognome: v.player.cognome,
      foto_url: v.player.foto_url,
      ruolo: v.player.ruolo,
      is_clown: v.player.is_clown,
      valore: v.valore,
    }));

  if (pool.length < 3) {
    return <EmptyState>Servono almeno tre giocatori attivi per riempire un pacchetto.</EmptyState>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold mb-1">Pack opening</h1>
        <p className="text-sm text-muted">
          Ogni bustina contiene tre figurine del gruppo. I giocatori che valgono di più sul mercato escono più di rado.
        </p>
      </div>
      <PackOpening pool={pool} />
    </div>
  );
}
