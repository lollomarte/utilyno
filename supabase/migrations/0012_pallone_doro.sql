-- Pallone d'Oro: tabelle per link personali e schede.
-- Eseguire una volta nello SQL editor di Supabase.
-- Gli id dei giocatori sono uuid (come negli URL /giocatori/<uuid>); se la tabella
-- dei giocatori non si chiama "players", adattare solo i commenti: nessuna foreign key la usa.

create table if not exists pdo_voters (
  id          uuid primary key default gen_random_uuid(),
  edition     int  not null,
  player_id   uuid not null,
  token       text not null unique,
  created_at  timestamptz not null default now(),
  voted_at    timestamptz,
  unique (edition, player_id)
);

create table if not exists pdo_ballots (
  voter_id    uuid primary key references pdo_voters(id) on delete cascade,
  picks       jsonb not null,
  updated_at  timestamptz not null default now()
);

-- Nessuna policy: solo la service role (server di Next.js) legge e scrive.
-- Il browser non puo' mai leggere token o schede.
alter table pdo_voters  enable row level security;
alter table pdo_ballots enable row level security;
