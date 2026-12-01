"use client";

import { useEffect, useState } from "react";

// Addobbi di Natale: si accendono da soli dal 1° dicembre al 6 gennaio
// (ora di Roma) e spariscono dopo l'Epifania, senza toccare il codice.
function inSeason(now = new Date()) {
  const [m, d] = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", month: "numeric", day: "numeric" })
    .formatToParts(now)
    .reduce<number[]>((acc, p) => (p.type === "month" ? [Number(p.value), acc[1]] : p.type === "day" ? [acc[0], Number(p.value)] : acc), [0, 0]);
  return m === 12 || (m === 1 && d <= 6);
}

// Calcolato sul client: il layout è statico e una data presa in build resterebbe ferma.
export function useChristmas() {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(inSeason()), []);
  return on;
}

// Cappello di Babbo Natale (verde, per staccare dal rosso) sopra lo scudetto "Calciotto".
export function SantaHat() {
  return (
    <svg
      className="xmas-hat"
      width="30"
      height="26"
      viewBox="0 0 30 26"
      aria-hidden
    >
      <path d="M3 20 C6 9 13 3 21 4 C25 5 27 9 26 13 L22 11 C20 14 20 17 21 20 Z" fill="var(--accent-bright)" />
      <path d="M3 20 C6 9 13 3 21 4" stroke="rgba(0,0,0,0.18)" strokeWidth="1" fill="none" />
      <rect x="1" y="18" width="23" height="6" rx="3" fill="#fbf6ea" stroke="rgba(60,40,20,0.25)" strokeWidth="0.8" />
      <circle cx="26" cy="14" r="3.4" fill="#fbf6ea" stroke="rgba(60,40,20,0.25)" strokeWidth="0.8" />
    </svg>
  );
}

// Filo di palline appeso sotto la fascia tricolore, nei colori dell'album.
const BALLS = ["var(--album-red)", "var(--album-yellow)", "var(--album-blue)", "var(--accent)"];

export function Garland() {
  const w = 44; // distanza tra una pallina e l'altra
  return (
    <svg className="xmas-garland" width="100%" height="22" aria-hidden>
      <defs>
        <pattern id="xmas-garland" width={w * BALLS.length} height="22" patternUnits="userSpaceOnUse">
          {BALLS.map((c, i) => {
            const x = i * w;
            return (
              <g key={i}>
                <path d={`M${x} 1 Q${x + w / 2} 9 ${x + w} 1`} stroke="#2f5d3a" strokeWidth="1.4" fill="none" />
                <line x1={x + w / 2} y1="5" x2={x + w / 2} y2="9" stroke="#8a7a62" strokeWidth="1" />
                <rect x={x + w / 2 - 2} y="8" width="4" height="3" rx="0.8" fill="#b89a5a" />
                <circle cx={x + w / 2} cy="15" r="5" fill={c} />
                <circle cx={x + w / 2 - 1.8} cy="13.2" r="1.4" fill="rgba(255,255,255,0.75)" />
              </g>
            );
          })}
        </pattern>
      </defs>
      <rect width="100%" height="22" fill="url(#xmas-garland)" />
    </svg>
  );
}
