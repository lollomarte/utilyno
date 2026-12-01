"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { submitBallot } from "../actions";
import type { Category, Picks, Role } from "@/lib/pdo/config";

type P = { id: string; name: string; role: Role | null };

const PTS = [3, 2, 1];
const ORD = ["1ª scelta", "2ª scelta", "3ª scelta"];

export default function VoteForm(props: {
  token: string;
  voterName: string;
  selfId: string;
  players: P[];
  initial: Picks;
  alreadyVoted: boolean;
  closed: boolean;
  deadline: string | null;
  categories: Category[];
  edition: number;
}) {
  const { categories: CATS, players } = props;
  const [picks, setPicks] = useState<Picks>(props.initial);
  const [step, setStep] = useState(0); // 0 intro, 1..n categorie, n+1 riepilogo
  const [sheet, setSheet] = useState<{ cat: number; slot: number } | null>(null);
  const [q, setQ] = useState("");
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  const [egg, setEgg] = useState(false); // easter egg: Avallone primo tra i portieri
  const [pending, start] = useTransition();

  useEffect(() => { window.scrollTo({ top: 0 }); }, [step, done]);

  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const nm = (id: string | null) => (id ? byId.get(id)?.name ?? "" : "");
  const total = CATS.length + 2;

  function set(cat: Category, slot: number, id: string | null) {
    if (cat.key === "por" && slot === 0 && id && byId.get(id)?.name === "Avallone Alessio") setEgg(true);
    setPicks((s) => {
      const arr = [...(s[cat.key] ?? [null, null, null])];
      arr[slot] = id;
      return { ...s, [cat.key]: arr };
    });
  }

  function send() {
    setErr("");
    start(async () => {
      const r = await submitBallot(props.token, picks);
      if (r.ok) setDone(true);
      else setErr(r.error ?? "Errore");
    });
  }

  const Dots = () => (
    <div className="pdo-dots" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < step ? "done" : i === step ? "now" : ""} />
      ))}
    </div>
  );

  if (props.closed)
    return (
      <section className="pdo-card">
        <h1>Pippi Awards {props.edition}</h1>
        <p>Le votazioni sono chiuse{props.deadline ? ` dal ${props.deadline}` : ""}. Le schede inviate sono state registrate.</p>
      </section>
    );

  if (done)
    return (
      <section className="pdo-card">
        <h1>Scheda inviata</h1>
        <p>Grazie {props.voterName}, il tuo voto è registrato. Se cambi idea puoi riaprire questo link e inviare di nuovo: conta l&apos;ultima scheda.{props.deadline ? ` Puoi modificarla fino al ${props.deadline}.` : ""}</p>
        <button className="pdo-btn" onClick={() => { setDone(false); setStep(CATS.length + 1); }}>Modifica la scheda</button>
      </section>
    );

  const cat = step >= 1 && step <= CATS.length ? CATS[step - 1] : null;

  return (
    <>
      <header className="pdo-head">
        <div className="pdo-eyebrow">Calciotto di Pippi · Stagione {props.edition}</div>
        <h1>Pippi Awards</h1>
      </header>
      <Dots />

      {step === 0 && (
        <section className="pdo-card">
          <h2>Ciao {props.voterName || "giocatore"}</h2>
          <p>
            Per ogni categoria scegli fino a tre giocatori: la prima scelta vale 3 punti, la seconda 2, la terza 1. Puoi lasciare vuote le scelte che non vuoi dare. Puoi votare anche te stesso, ma solo come 3ª scelta.
            Questo link è tuo: non condividerlo.
          </p>
          {props.deadline && <p className="pdo-note">Puoi votare e modificare la scheda fino al {props.deadline}, poi le votazioni si chiudono.</p>}
          {props.alreadyVoted && <p className="pdo-note">Hai già votato. Puoi rivedere e cambiare la scheda: conta l&apos;ultima inviata.</p>}
          <button className="pdo-btn primary" onClick={() => setStep(1)}>{props.alreadyVoted ? "Rivedi la scheda" : "Inizia a votare"}</button>
        </section>
      )}

      {cat && (
        <>
          <div className="pdo-meta">
            <span className="pdo-eyebrow">Categoria {step} di {CATS.length}</span>
            {cat.prizes > 1 && <span className="pdo-badge">{cat.prizes} premi</span>}
          </div>
          <h2>{cat.title}</h2>
          {cat.prizes > 1 && <p className="pdo-note">Vincono i due più votati: servono entrambi per comporre il 3-3-1.</p>}
          {cat.hint && <p className="pdo-note">{cat.hint}</p>}
          <div className="pdo-slots">
            {[0, 1, 2].map((s) => {
              const id = picks[cat.key]?.[s] ?? null;
              return (
                <div key={s}>
                  <button className="pdo-slot" onClick={() => { setSheet({ cat: step - 1, slot: s }); setQ(""); }}>
                    <span className="pts">{PTS[s]}<small>PUNTI</small></span>
                    <span className={id ? "who" : "who empty"}>{id ? <><small>{ORD[s]}</small>{nm(id)}</> : "Scegli un giocatore"}</span>
                    <span className="role">{id ? "" : "+"}</span>
                  </button>
                  {id && <button className="pdo-clear" onClick={() => set(cat, s, null)}>Rimuovi {ORD[s]}</button>}
                </div>
              );
            })}
          </div>
          <div className="pdo-row">
            <button className="pdo-btn" onClick={() => setStep(step - 1)}>Indietro</button>
            <button className="pdo-btn primary" onClick={() => setStep(step + 1)}>{step === CATS.length ? "Rivedi" : "Avanti"}</button>
          </div>
        </>
      )}

      {step === CATS.length + 1 && (
        <>
          <h2>Controlla la scheda</h2>
          <section className="pdo-card">
            {CATS.map((c, i) => (
              <div key={c.key} className="pdo-sumrow">
                <b>{c.title} <button className="pdo-link" onClick={() => setStep(i + 1)}>modifica</button></b>
                {(picks[c.key] ?? []).map((id, s) => (id ? <span key={s}>{s + 1}. {nm(id)}</span> : null))}
                {!(picks[c.key] ?? []).some(Boolean) && <span className="pdo-note">Nessuna preferenza</span>}
              </div>
            ))}
          </section>
          {err && <p className="pdo-err">{err}</p>}
          <div className="pdo-row">
            <button className="pdo-btn" onClick={() => setStep(step - 1)}>Indietro</button>
            <button className="pdo-btn gold" disabled={pending} onClick={send}>{pending ? "Invio…" : "Invia la scheda"}</button>
          </div>
        </>
      )}

      {egg && (
        <div className="pdo-egg" role="alertdialog" aria-label="No ma dai?" onClick={() => setEgg(false)}>
          <div className="pdo-egg-card" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/pdo/no-ma-dai.jpg" alt="" width={436} height={245} />
            <p>No ma dai?</p>
            <button className="pdo-btn primary" onClick={() => setEgg(false)}>Sì, confermo</button>
          </div>
        </div>
      )}

      {sheet && (() => {
        const c = CATS[sheet.cat];
        const taken = new Set((picks[c.key] ?? []).filter((v, s) => v && s !== sheet.slot));
        const needle = q.trim().toLowerCase();
        const list = players.filter(
          (p) =>
            (!needle || p.name.toLowerCase().includes(needle)) &&
            (sheet.slot === 2 || p.id !== props.selfId),
        );
        return (
          <div className="pdo-ovl" onClick={() => setSheet(null)}>
            <div className="pdo-sheet" role="dialog" aria-label="Scegli giocatore" onClick={(e) => e.stopPropagation()}>
              <div className="pdo-meta">
                <h3>{ORD[sheet.slot]} · {c.title}</h3>
                <button className="pdo-clear" onClick={() => setSheet(null)}>Chiudi</button>
              </div>
              <input type="search" autoFocus placeholder="Cerca un nome" value={q} onChange={(e) => setQ(e.target.value)} />
              <div className="pdo-list">
                {list.length === 0 && <p className="pdo-note">Nessun giocatore trovato.</p>}
                {list.map((p) => (
                  <button
                    key={p.id}
                    className="pdo-pl"
                    disabled={taken.has(p.id)}
                    onClick={() => { set(c, sheet.slot, p.id); setSheet(null); }}
                  >
                    <span>{p.name}</span>
                    <span className="role">{taken.has(p.id) ? "già scelto" : ""}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
