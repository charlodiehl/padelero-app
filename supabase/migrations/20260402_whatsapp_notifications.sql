-- Migration: WhatsApp Notifications for Reservas
-- Date: 2026-04-02
-- Feature: PAD-30 — Notificaciones WhatsApp para reservas

-- 1. Agregar columna phone a users
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS whatsapp_opt_in BOOLEAN DEFAULT true;

-- 2. Tabla de logs de notificaciones WhatsApp
CREATE TABLE IF NOT EXISTS notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id UUID REFERENCES reservas(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES users(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('confirmacion', 'recordatorio_24h', 'cancelacion')),
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'enviado', 'fallido', 'omitido')),
  phone TEXT NOT NULL,
  mensaje TEXT,
  error_mensaje TEXT,
  proveedor TEXT DEFAULT 'kapso',
  proveedor_message_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  sent_at TIMESTAMPTZ
);

-- Índices para queries frecuentes
CREATE INDEX IF NOT EXISTS idx_notification_logs_reserva ON notification_logs(reserva_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_usuario ON notification_logs(usuario_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_tipo ON notification_logs(tipo);
CREATE INDEX IF NOT EXISTS idx_notification_logs_estado ON notification_logs(estado);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created ON notification_logs(created_at DESC);

-- 3. Permisos RLS (Row Level Security)
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

-- Admins pueden ver todo
CREATE POLICY "Admins can view all notification logs"
  ON notification_logs FOR SELECT
  USING (auth.role() = 'service_role');

-- Service role puede insertar/actualizar
CREATE POLICY "Service role can insert notification logs"
  ON notification_logs FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role can update notification logs"
  ON notification_logs FOR UPDATE
  USING (auth.role() = 'service_role');

-- 4. Vista para estadísticas del dashboard
CREATE OR REPLACE VIEW notification_stats AS
SELECT
  DATE_TRUNC('day', created_at) AS dia,
  tipo,
  estado,
  COUNT(*) AS cantidad
FROM notification_logs
GROUP BY 1, 2, 3
ORDER BY 1 DESC, 2, 3;

-- 5. Comentario de documentación
COMMENT ON TABLE notification_logs IS 'Registro de todas las notificaciones WhatsApp enviadas para reservas';
COMMENT ON COLUMN notification_logs.tipo IS 'confirmacion=nueva reserva, recordatorio_24h=24hs antes, cancelacion=reserva cancelada';
COMMENT ON COLUMN notification_logs.estado IS 'pendiente=en cola, enviado=OK, fallido=error API, omitido=usuario sin phone';
