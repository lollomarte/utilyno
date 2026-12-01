// Configurazione dei Pippi Awards (ex Pallone d'Oro). Questo è il file da ritoccare ogni anno.

export const EDITION = 2026;

// Data ISO (es. "2026-12-20T23:59:00+01:00") per chiudere i voti da solo; null = aperte.
export const CLOSES_AT: string | null = "2026-12-14T20:00:00+01:00";

// Come mostrare la scadenza nei testi (tenerla allineata a CLOSES_AT).
export const CLOSES_LABEL = "14 dicembre alle 20:00";

// true = nessuno può votare se stesso.
export const BLOCK_SELF_VOTE = false;

// Ricevono il link solo i giocatori attivi con almeno queste presenze in totale.
export const MIN_PRESENCES = 1;

export type Role = "Dif" | "Cen" | "Att" | "Est";

export const ROLE_LABEL: Record<Role, string> = { Dif: "Dif", Cen: "Cen", Att: "Att", Est: "Est" };

export type Category = {
  key: string;
  title: string;
  prizes: number; // quanti vincitori (terzino e ala: 2)
  roles: Role[] | null; // filtro suggerito; null = tutti
  hint?: string;
};

export const CATEGORIES: Category[] = [
  { key: "por", title: "Miglior portiere", prizes: 1, roles: null },
  { key: "dc", title: "Miglior difensore centrale", prizes: 1, roles: ["Dif"] },
  { key: "ter", title: "Miglior terzino", prizes: 2, roles: ["Dif", "Est"] },
  { key: "cc", title: "Miglior centrocampista centrale", prizes: 1, roles: ["Cen"] },
  { key: "ala", title: "Miglior ala", prizes: 2, roles: ["Cen", "Att", "Est"] },
  { key: "att", title: "Miglior attaccante", prizes: 1, roles: ["Att"] },
  { key: "mip", title: "Most Improved Player (MIP)", prizes: 1, roles: null, hint: "Chi è migliorato di più rispetto all'anno scorso." },
  { key: "mvp", title: "Most Valuable Player (MVP)", prizes: 1, roles: null, hint: "Il giocatore più decisivo della stagione." },
  { key: "jol", title: "Miglior Jolly", prizes: 1, roles: null, hint: "Chi si adatta a qualsiasi ruolo." },
];

// Punti per 1ª, 2ª, 3ª scelta.
export const POINTS = [3, 2, 1];

export type Picks = Record<string, (string | null)[]>; // categoria -> [id1, id2, id3]
