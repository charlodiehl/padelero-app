-- PAD-188: Sincronización con Google Calendar e iCal
-- Agrega calendar_token a users y crea vista para el feed iCal

-- 1. Campo calendar_token en users (UUID único, autogenerado)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS calendar_token UUID DEFAULT gen_random_uuid() NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS users_calendar_token_idx
  ON users (calendar_token);

-- 2. Vista para el feed iCal: reservas con datos de cancha y club
CREATE OR REPLACE VIEW user_upcoming_reservations_for_calendar AS
SELECT
  r.id,
  r.usuario_id,
  r.fecha,
  r.hora_inicio,
  r.hora_fin,
  r.estado,
  r.tipo,
  r.turno_fijo_id,
  r.created_at,
  c.nombre  AS cancha_nombre,
  c.tipo    AS cancha_tipo,
  cl.id     AS club_id,
  cl.nombre AS club_nombre,
  cl.direccion AS club_direccion,
  cl.telefono  AS club_telefono,
  cl.slug      AS club_slug
FROM reservas r
JOIN canchas c  ON c.id  = r.cancha_id
JOIN clubes  cl ON cl.id = r.club_id
WHERE r.estado IN ('confirmada', 'pendiente');
