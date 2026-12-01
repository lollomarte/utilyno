"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PaniniSticker } from "@/components/PaniniSticker";
import { Confetti } from "@/components/Confetti";
import { formatMarketValue, marketTier } from "@/lib/format";
import type { Ruolo } from "@/lib/types";

export interface PackPlayer {
  id: string;
  nome: string;
  cognome: string;
  foto_url: string | null;
  ruolo: Ruolo | null;
  is_clown: boolean;
  valore: number;
}

// Stessa soglia della figurina dorata nel mercato (fascia "Pallone d'Oro").
const FOIL_THRESHOLD = 100;
const isFoil = (p: PackPlayer) => !p.is_clown && p.valore >= FOIL_THRESHOLD;

// Probabilità che un pacchetto contenga una figurina d'oro (al massimo una).
const GOLD_CHANCE = 0.1;

// Estrazione pesata senza doppioni: chi vale di più esce più di rado.
function drawPack(pool: PackPlayer[]): PackPlayer[] {
  const golds = pool.filter(isFoil);
  const left = pool.filter((p) => !isFoil(p));
  const out: PackPlayer[] = [];
  if (golds.length && Math.random() < GOLD_CHANCE) out.push(golds[Math.floor(Math.random() * golds.length)]);
  while (out.length < 3 && left.length) {
    const w = left.map((p) => 1 / Math.pow(Math.max(p.valore, 0) + 10, 0.6));
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    let i = 0;
    while (r > w[i] && i < w.length - 1) r -= w[i++];
    out.push(left.splice(i, 1)[0]);
  }
  // Posizioni: sinistra, destra e al centro la più forte, girata per ultima.
  const [a, b, c] = out.sort((x, y) => x.valore - y.valore);
  return [a, c, b];
}
const REVEAL_ORDER = [0, 2, 1];

type Stage = "closed" | "opening" | "cards";

export function PackOpening({ pool }: { pool: PackPlayer[] }) {
  const reduce = useReducedMotion();
  const [stage, setStage] = useState<Stage>("closed");
  const [cards, setCards] = useState<PackPlayer[]>([]);
  const [shown, setShown] = useState(0); // quante figurine sono girate
  const [teasing, setTeasing] = useState(false); // attesa prima della figurina d'oro
  const [opened, setOpened] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, reduce ? 0 : ms));

  function open() {
    if (stage !== "closed") return;
    const pack = drawPack(pool);
    setCards(pack);
    setShown(0);
    setTeasing(false);
    setStage("opening");
    later(1500, () => setStage("cards"));
    // Le figurine si girano una alla volta; prima di quella d'oro c'è una pausa col bagliore.
    let t = 2300;
    REVEAL_ORDER.forEach((pos, k) => {
      const gold = isFoil(pack[pos]);
      if (gold) {
        later(t, () => setTeasing(true));
        t += 1100;
      }
      later(t, () => { setTeasing(false); setShown(k + 1); });
      t += 750;
    });
    setOpened((n) => n + 1);
  }

  function again() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStage("closed");
    setShown(0);
  }

  const done = stage === "cards" && shown === 3;
  const total = cards.reduce((s, p) => s + p.valore, 0);
  const gotGold = done && cards.some(isFoil);

  return (
    <div className="flex flex-col items-center gap-5 py-2">
      <div className="relative flex min-h-[420px] w-full items-center justify-center">
        <AnimatePresence mode="wait">
          {stage !== "cards" ? (
            <motion.div key="pack" exit={{ y: 40, opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }}>
              <Pack opening={stage === "opening"} onOpen={open} />
            </motion.div>
          ) : (
            <motion.div key="cards" className="grid w-full max-w-xl grid-cols-3 gap-3 sm:gap-5">
              {cards.map((p, pos) => {
                const k = REVEAL_ORDER.indexOf(pos);
                return (
                  <motion.div
                    key={p.id}
                    initial={{ y: 160, opacity: 0, rotate: pos === 0 ? -8 : pos === 2 ? 8 : 0 }}
                    animate={{ y: 0, opacity: 1, rotate: 0 }}
                    transition={{ delay: 0.12 * pos, type: "spring", stiffness: 160, damping: 18 }}
                  >
                    <FlipCard
                      player={p}
                      revealed={shown > k}
                      glowing={teasing && shown === k}
                    />
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {gotGold && <Confetti pieces={60} />}

      {stage === "closed" && (
        <button type="button" onClick={open} className="pack-btn">
          Apri il pacchetto
        </button>
      )}

      {done && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-3 text-center"
        >
          <p className="text-sm text-muted">
            Valore del pacchetto <span className="font-display text-lg font-bold text-ink tabular-nums">{formatMarketValue(total)}</span>
            {opened > 1 && <> · bustine aperte: {opened}</>}
          </p>
          <button type="button" onClick={again} className="pack-btn">
            Apri un altro pacchetto
          </button>
        </motion.div>
      )}
    </div>
  );
}

// La bustina: si scuote, la striscia in alto si strappa e vola via.
function Pack({ opening, onOpen }: { opening: boolean; onOpen: () => void }) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      disabled={opening}
      aria-label="Apri il pacchetto"
      className="pack"
      animate={
        opening
          ? { rotate: [0, -3, 3, -4, 4, -2, 0], x: [0, -3, 3, -4, 4, 0, 0], transition: { duration: 0.7 } }
          : { y: [0, -6, 0], rotate: [-1.5, 1.5, -1.5], transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } }
      }
      whileHover={opening ? undefined : { scale: 1.03 }}
      whileTap={opening ? undefined : { scale: 0.97 }}
    >
      <motion.span
        className="pack-strip"
        animate={opening ? { x: 140, y: -120, rotate: 28, opacity: 0 } : { x: 0, y: 0, rotate: 0, opacity: 1 }}
        transition={opening ? { delay: 0.7, duration: 0.55, ease: "easeIn" } : { duration: 0 }}
      >
        <span className="pack-strip-text">Strappa qui</span>
      </motion.span>
      <span className="pack-body">
        <span className="pack-sheen" aria-hidden />
        <span className="pack-badge">
          <span>Calciotto</span>
        </span>
        <span className="pack-sub">di Pippi</span>
        <span className="pack-title">Figurine</span>
        <span className="pack-stripe" aria-hidden />
        <span className="pack-count">
          <b>3</b>
          <small>figurine</small>
        </span>
        <motion.span
          className="pack-light"
          aria-hidden
          initial={{ opacity: 0 }}
          animate={opening ? { opacity: [0, 0, 1] } : { opacity: 0 }}
          transition={{ duration: 1.4, times: [0, 0.55, 1] }}
        />
      </span>
    </motion.button>
  );
}

// Figurina coperta che si gira mostrando il giocatore.
function FlipCard({ player, revealed, glowing }: { player: PackPlayer; revealed: boolean; glowing: boolean }) {
  const foil = isFoil(player);
  const tier = marketTier(player.valore, player.is_clown);
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`pack-card ${glowing ? "is-glowing" : ""} ${revealed && foil ? "is-gold" : ""}`}>
        <motion.div
          className="pack-card-inner"
          initial={false}
          animate={{ rotateY: revealed ? 180 : 0, scale: revealed ? [1, 1.08, 1] : glowing ? [1, 1.04, 1] : 1 }}
          transition={{ rotateY: { duration: 0.55, ease: "easeInOut" }, scale: { duration: glowing ? 0.9 : 0.55, repeat: glowing ? Infinity : 0 } }}
        >
          <div className="pack-card-face pack-card-back" aria-hidden>
            <span className="pack-card-logo">Calciotto</span>
          </div>
          <div className="pack-card-face pack-card-front">
            <PaniniSticker player={player} foil={foil} className="w-full" sizes="(max-width: 640px) 33vw, 180px" />
          </div>
        </motion.div>
      </div>
      <motion.div
        initial={false}
        animate={{ opacity: revealed ? 1 : 0, y: revealed ? 0 : 6 }}
        transition={{ delay: revealed ? 0.35 : 0 }}
        className="flex w-full flex-col items-center gap-1 text-center"
      >
        <Link href={`/giocatori/${player.id}`} className="font-display text-base font-bold tabular-nums leading-none sm:text-lg">
          {formatMarketValue(player.valore)}
        </Link>
        <span className={`max-w-full truncate rounded-full border px-2 py-0.5 text-[10px] font-semibold sm:text-xs ${tier.className}`}>
          {tier.label}
        </span>
      </motion.div>
    </div>
  );
}
