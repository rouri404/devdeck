create table if not exists users (
  id bigint primary key,
  login text not null,
  name text,
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);
create unique index if not exists users_login_key on users (lower(login));

create table if not exists cards (
  login text primary key,
  result jsonb not null,
  fetched_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table if not exists card_histories (
  login text not null,
  years text not null,
  history jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (login, years)
);

create table if not exists duels (
  id text primary key,
  mode text not null check (mode in ('desafio', 'treino')),
  status text not null check (status in ('pendente', 'concluido')),
  challenger text not null,
  opponent text not null,
  winner text check (winner in ('a', 'b', 'empate')),
  created_at timestamptz not null,
  expires_at timestamptz not null,
  finished_at timestamptz,
  data jsonb not null
);
create index if not exists duels_challenger_idx on duels (challenger, created_at desc);
create index if not exists duels_opponent_idx on duels (opponent, created_at desc) where mode = 'desafio';

create table if not exists decks (
  owner text not null,
  login text not null,
  ovr integer not null,
  type text not null,
  added_at timestamptz not null default now()
);

create unique index if not exists decks_owner_login_key on decks (owner, lower(login));
create index if not exists decks_owner_idx on decks (owner, added_at desc);

create table if not exists matches (
  id text primary key,
  mode text not null check (mode in ('desafio', 'treino')),
  a text not null,
  b text not null,
  winner text not null check (winner in ('a', 'b', 'empate')),
  ended_by text not null,
  created_at timestamptz not null,
  finished_at timestamptz not null,
  data jsonb not null
);
create index if not exists matches_a_idx on matches (a, finished_at desc);
create index if not exists matches_b_idx on matches (b, finished_at desc);

create table if not exists user_prefs (
  login text primary key,
  hide_history boolean not null default false
);
