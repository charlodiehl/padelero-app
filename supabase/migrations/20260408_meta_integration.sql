-- PAD-47: Meta API infrastructure — tablas para tokens y eventos webhook
-- Nota: para producción se recomienda migrar meta_tokens a Supabase Vault
--       (vault.secrets) para mayor seguridad en el storage del access_token.

-- ─── meta_tokens: guarda el long-lived token de Meta por cuenta ─────────────
create table if not exists meta_tokens (
  id              uuid primary key default gen_random_uuid(),
  ig_account_id   text not null unique,   -- META_INSTAGRAM_ACCOUNT_ID
  access_token    text not null,           -- long-lived token (60 días)
  expires_at      timestamptz not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- Solo el service role puede leer/escribir tokens
alter table meta_tokens enable row level security;

create policy "service role only - meta_tokens"
  on meta_tokens
  as restrictive
  for all
  to authenticated
  using (false)
  with check (false);

-- ─── meta_webhook_events: log de todos los eventos recibidos ─────────────────
create table if not exists meta_webhook_events (
  id              uuid primary key default gen_random_uuid(),
  event_type      text not null,           -- 'message' | 'comments' | 'mentions'
  ig_account_id   text,
  -- Mensajes
  sender_id       text,
  recipient_id    text,
  message_id      text,
  -- Comments / mentions
  media_id        text,
  comment_id      text,
  from_id         text,
  from_username   text,
  -- Común
  text            text,
  timestamp       timestamptz,
  raw_payload     jsonb,
  created_at      timestamptz not null default now()
);

create index if not exists meta_webhook_events_event_type_idx
  on meta_webhook_events (event_type);

create index if not exists meta_webhook_events_created_at_idx
  on meta_webhook_events (created_at desc);

-- Solo service role puede leer/escribir eventos
alter table meta_webhook_events enable row level security;

create policy "service role only - meta_webhook_events"
  on meta_webhook_events
  as restrictive
  for all
  to authenticated
  using (false)
  with check (false);
