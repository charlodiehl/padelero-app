-- PAD-71: Configuración de MercadoPago por club
-- Cada club que quiera cobrar online configura sus credenciales MP acá.

create table if not exists public.club_mp_config (
  id                uuid        primary key default gen_random_uuid(),
  club_id           text        not null unique, -- mismo id que en canchas.club_id
  mp_access_token   text,                        -- access token de producción del club (server-side only)
  mp_public_key     text,                        -- public key para el Brick de frontend
  comision_pct      numeric(5,2) not null default 0, -- % comisión que cobra Padelero
  activo            boolean     not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Solo el service role puede leer tokens; nunca exponer con anon key
alter table public.club_mp_config enable row level security;

-- Política: solo lectura desde service role (no hay policy para anon/user)
-- Los endpoints server-side usan supabaseAdmin, no el cliente público

-- Trigger para updated_at (reutiliza la función creada en torneos migration)
create trigger club_mp_config_updated_at
  before update on public.club_mp_config
  for each row execute function public.set_updated_at();

-- Index por club_id para lookups rápidos
create index if not exists club_mp_config_club_id_idx on public.club_mp_config(club_id);
