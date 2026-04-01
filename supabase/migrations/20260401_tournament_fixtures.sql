-- Tournament fixtures schema
-- Feature 2: Auto-generate tournament fixtures

-- Tournaments table
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  club_id text not null,              -- references clubs (will be uuid when clubs move to DB)
  name text not null,
  format text not null default 'single_elimination'
    check (format in ('single_elimination', 'double_elimination', 'round_robin')),
  start_date date not null,
  status text not null default 'draft'
    check (status in ('draft', 'open', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tournament participants
create table if not exists public.tournament_participants (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  name text not null,
  seed integer,
  created_at timestamptz not null default now()
);

-- Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  round integer not null,
  match_number integer not null,
  player1_id uuid references public.tournament_participants(id),
  player2_id uuid references public.tournament_participants(id),
  score text,
  winner_id uuid references public.tournament_participants(id),
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed', 'bye')),
  next_match_id uuid references public.matches(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tournament_id, round, match_number)
);

-- Indexes
create index if not exists tournaments_club_id_idx on public.tournaments(club_id);
create index if not exists matches_tournament_id_idx on public.matches(tournament_id);
create index if not exists tournament_participants_tournament_id_idx on public.tournament_participants(tournament_id);

-- Updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tournaments_updated_at
  before update on public.tournaments
  for each row execute procedure public.set_updated_at();

create trigger matches_updated_at
  before update on public.matches
  for each row execute procedure public.set_updated_at();

-- Row-level security (open read, club admin write — roles TBD in Phase 2 auth)
alter table public.tournaments enable row level security;
alter table public.tournament_participants enable row level security;
alter table public.matches enable row level security;

-- Temporary permissive policies until auth is set up (Phase 2)
create policy "Public read tournaments" on public.tournaments for select using (true);
create policy "Public read participants" on public.tournament_participants for select using (true);
create policy "Public read matches" on public.matches for select using (true);

create policy "Anon insert tournaments" on public.tournaments for insert with check (true);
create policy "Anon insert participants" on public.tournament_participants for insert with check (true);
create policy "Anon insert matches" on public.matches for insert with check (true);
create policy "Anon update matches" on public.matches for update using (true);
