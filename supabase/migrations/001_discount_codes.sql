-- Migration: Cupones y Códigos de Descuento para Clubes (PAD-206)
-- Ejecutar en Supabase SQL Editor o vía Supabase CLI

-- Tabla principal de códigos de descuento
CREATE TABLE IF NOT EXISTS discount_codes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id         UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  codigo          TEXT NOT NULL,
  tipo            TEXT NOT NULL CHECK (tipo IN ('percent', 'fixed', 'free')),
  valor           NUMERIC(10, 2) NOT NULL DEFAULT 0, -- porcentaje (0-100) o monto ARS
  descripcion     TEXT,
  min_reserva_ars NUMERIC(10, 2) DEFAULT 0,          -- monto mínimo de reserva para aplicar
  max_usos_total  INTEGER,                            -- NULL = ilimitado
  max_usos_por_usuario INTEGER NOT NULL DEFAULT 1,
  usos_actuales   INTEGER NOT NULL DEFAULT 0,
  cancha_id       UUID REFERENCES canchas(id) ON DELETE SET NULL,  -- NULL = todas las canchas
  horario_inicio  TIME,                               -- NULL = sin restricción horaria
  horario_fin     TIME,
  dias_semana     INTEGER[],                          -- NULL = todos los días. 0=dom, 1=lun, ..., 6=sab
  activo          BOOLEAN NOT NULL DEFAULT true,
  vence_at        TIMESTAMPTZ,                        -- NULL = sin vencimiento
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, codigo)
);

-- Tabla de registro de usos
CREATE TABLE IF NOT EXISTS discount_code_uses (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id                 UUID NOT NULL REFERENCES discount_codes(id) ON DELETE CASCADE,
  usuario_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reserva_id              UUID NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
  descuento_aplicado_ars  NUMERIC(10, 2) NOT NULL,
  used_at                 TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices para queries frecuentes
CREATE INDEX IF NOT EXISTS idx_discount_codes_club    ON discount_codes(club_id);
CREATE INDEX IF NOT EXISTS idx_discount_codes_codigo  ON discount_codes(club_id, codigo);
CREATE INDEX IF NOT EXISTS idx_discount_code_uses_code ON discount_code_uses(code_id);
CREATE INDEX IF NOT EXISTS idx_discount_code_uses_user ON discount_code_uses(usuario_id);

-- RLS (Row Level Security)
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_code_uses ENABLE ROW LEVEL SECURITY;

-- Política: solo admin/owner del club puede gestionar sus códigos
-- (cuando F24 Roles esté implementado, reemplazar por verificación de rol real)
CREATE POLICY "Club admins manage discount codes"
  ON discount_codes
  FOR ALL
  USING (true)  -- TODO: reemplazar con: auth.uid() IN (SELECT user_id FROM club_members WHERE club_id = discount_codes.club_id AND role IN ('admin', 'owner'))
  WITH CHECK (true);

-- Política: cualquier usuario autenticado puede ver códigos activos de un club
CREATE POLICY "Players can read active codes"
  ON discount_codes
  FOR SELECT
  USING (activo = true);

-- Política: el historial de usos es accesible para el admin del club
CREATE POLICY "Club admins read discount code uses"
  ON discount_code_uses
  FOR SELECT
  USING (true);  -- TODO: verificar que auth.uid() es admin del club del código

-- Función helper para incrementar usos_actuales al registrar un uso
CREATE OR REPLACE FUNCTION increment_discount_code_uses()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE discount_codes
  SET usos_actuales = usos_actuales + 1
  WHERE id = NEW.code_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_increment_discount_code_uses
  AFTER INSERT ON discount_code_uses
  FOR EACH ROW EXECUTE FUNCTION increment_discount_code_uses();
