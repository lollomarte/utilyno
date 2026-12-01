import { SOSIA } from "@/lib/sosia";

export const metadata = { title: "Crediti foto · Calciotto di Pippi" };

// Attribuzione dei ritratti usati come controfigure (licenze Creative Commons).
export default function CreditiFotoPage() {
  const list = [...new Map(Object.values(SOSIA).map((s) => [s.src, s])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, "it")
  );
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold mb-1">Crediti foto</h1>
        <p className="text-sm text-muted">
          Chi non ha ancora una foto sulla figurina ha una controfigura: un calciatore famoso dello stesso ruolo.
          I ritratti vengono da Wikimedia Commons e sono usati secondo le loro licenze.
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
        {list.map((s) => (
          <li key={s.src} className="px-4 py-3 text-sm">
            <p className="font-semibold">{s.name}</p>
            <p className="text-muted">
              Foto: {s.author} · {s.license} ·{" "}
              <a href={s.source} target="_blank" rel="noopener noreferrer" className="underline">
                Wikimedia Commons
              </a>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
