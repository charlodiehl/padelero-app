-- PAD-152: Sistema de Waitlist para Canchas
-- Tabla para gestionar listas de espera cuando un slot está ocupado

CREATE TABLE IF NOT EXISTS waitlist_entries (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reserva_slot_id  UUID NOT NULL,          -- ID del slot/turno ocupado
  usuario_id       UUID NOT NULL,          -- ID del usuario en espera
  club_id          UUID NOT NULL,          -- Club al que pertenece la cancha
  fecha_turno      DATE NOT NULL,          -- Fecha del turno deseado
  hora_inicio      TIME NOT NULL,          -- Hora de inicio del turno
  posicion         INTEGER NOT NULL DEFAULT 1, -- Posición en la lista (1 = primero)
  estado           TEXT NOT NULL DEFAULT 'waiting'
                     CHECK (estado IN ('waiting', 'notified', 'expired', 'confirmed', 'cancelled')),
  telefono         TEXT,                   -- Teléfono para notificación WhatsApp
  notificado_at    TIMESTAMPTZ,            -- Cuándo se envió la notificación
  expira_at        TIMESTAMPTZ,            -- Cuándo expira la ventana de confirmación (15min)
  created_at       TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at       TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Índices para queries frecuentes
CREATE INDEX IF NOT EXISTS idx_waitlist_slot ON waitlist_entries (reserva_slot_id, posicion);
CREATE INDEX IF NOT EXISTS idx_waitlist_usuario ON waitlist_entries (usuario_id, estado);
CREATE INDEX IF NOT EXISTS idx_waitlist_club ON waitlist_entries (club_id, fecha_turno);

-- RLS: habilitar Row Level Security
ALTER TABLE waitlist_entries ENABLE ROW LEVEL SECURITY;

-- Policy: cualquier usuario puede leer su propia lista de espera
CREATE POLICY "waitlist_select_own"
  ON waitlist_entries FOR SELECT
  USING (true); -- permisivo temporalmente; en Phase 2 usar: usuario_id = auth.uid()

-- Policy: insertar entradas (anon por ahora; Phase 2 usará auth.uid())
CREATE POLICY "waitlist_insert"
  ON waitlist_entries FOR INSERT
  WITH CHECK (true);

-- Policy: el service role puede actualizar (para notificaciones y confirmaciones)
CREATE POLICY "waitlist_update_service"
  ON waitlist_entries FOR UPDATE
  USING (true);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_waitlist_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER waitlist_updated_at_trigger
  BEFORE UPDATE ON waitlist_entries
  FOR EACH ROW EXECUTE FUNCTION update_waitlist_updated_at();

-- Función para reordenar posiciones cuando se cancela una entrada
CREATE OR REPLACE FUNCTION reorder_waitlist_positions()
RETURNS TRIGGER AS $$
BEGIN
  -- Solo reordenar si se cancela/confirma/expira una entrada
  IF NEW.estado IN ('cancelled', 'confirmed', 'expired') AND OLD.estado = 'waiting' THEN
    UPDATE waitlist_entries
    SET posicion = posicion - 1
    WHERE reserva_slot_id = NEW.reserva_slot_id
      AND estado = 'waiting'
      AND posicion > OLD.posicion;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER waitlist_reorder_trigger
  AFTER UPDATE ON waitlist_entries
  FOR EACH ROW EXECUTE FUNCTION reorder_waitlist_positions();

-- Comentario en la tabla
COMMENT ON TABLE waitlist_entries IS 'Lista de espera para slots de canchas ocupados (PAD-152)';
