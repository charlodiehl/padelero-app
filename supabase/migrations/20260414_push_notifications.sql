-- PAD-191: PWA — tablas para push notifications

-- Suscripciones push de cada usuario/dispositivo
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id   UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint     TEXT NOT NULL,
  p256dh       TEXT NOT NULL,
  auth         TEXT NOT NULL,
  user_agent   TEXT,
  activa       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (usuario_id, endpoint)
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios ven sus propias suscripciones"
  ON push_subscriptions FOR SELECT
  USING (auth.uid() = usuario_id);

CREATE POLICY "Usuarios insertan sus suscripciones"
  ON push_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Usuarios actualizan sus suscripciones"
  ON push_subscriptions FOR UPDATE
  USING (auth.uid() = usuario_id);

CREATE POLICY "Usuarios eliminan sus suscripciones"
  ON push_subscriptions FOR DELETE
  USING (auth.uid() = usuario_id);

-- Log de notificaciones enviadas
CREATE TABLE IF NOT EXISTS push_notifications_log (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo        TEXT NOT NULL, -- 'reserva_confirmada', 'recordatorio_2h', 'waitlist', 'desafio', 'torneo', 'referido', 'resena'
  titulo      TEXT NOT NULL,
  cuerpo      TEXT NOT NULL,
  data        JSONB,
  enviado_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  clicked_at  TIMESTAMPTZ
);

ALTER TABLE push_notifications_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios ven su propio log"
  ON push_notifications_log FOR SELECT
  USING (auth.uid() = usuario_id);
