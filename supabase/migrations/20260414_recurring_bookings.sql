-- Migration: Extensión de Turnos Fijos para Reservas Recurrentes (PAD-167)
-- Fecha: 2026-04-14
--
-- La tabla turnos_fijos ya existe con uso en producción.
-- Esta migración agrega las columnas faltantes para soportar el flujo completo
-- de reservas recurrentes desde el lado del jugador.
-- Todos los cambios son ADITIVOS — no rompen funcionalidad existente.

-- 1. Columnas nuevas en turnos_fijos
ALTER TABLE public.turnos_fijos
  ADD COLUMN IF NOT EXISTS fecha_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS fecha_fin DATE,
  ADD COLUMN IF NOT EXISTS precio_por_sesion NUMERIC(10, 2),
  ADD COLUMN IF NOT EXISTS estado VARCHAR(20) NOT NULL DEFAULT 'active'
    CHECK (estado IN ('active', 'paused', 'cancelled')),
  ADD COLUMN IF NOT EXISTS mp_subscription_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Sincronizar estado con el campo activo existente (para registros previos)
UPDATE public.turnos_fijos
  SET estado = CASE WHEN activo = true THEN 'active' ELSE 'paused' END
  WHERE estado = 'active'; -- solo los que tienen el default, para no sobreescribir

-- 2. Linkear instancias de reservas con su turno fijo padre
ALTER TABLE public.reservas
  ADD COLUMN IF NOT EXISTS turno_fijo_id UUID REFERENCES public.turnos_fijos(id) ON DELETE SET NULL;

-- 3. Índices de performance
CREATE INDEX IF NOT EXISTS idx_turnos_fijos_club_cancha ON public.turnos_fijos(club_id, cancha_id);
CREATE INDEX IF NOT EXISTS idx_turnos_fijos_usuario ON public.turnos_fijos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_turnos_fijos_estado ON public.turnos_fijos(estado);
CREATE INDEX IF NOT EXISTS idx_reservas_turno_fijo ON public.reservas(turno_fijo_id);

-- 4. Trigger updated_at para turnos_fijos
CREATE OR REPLACE FUNCTION public.set_turnos_fijos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_turnos_fijos_updated_at ON public.turnos_fijos;
CREATE TRIGGER trg_turnos_fijos_updated_at
  BEFORE UPDATE ON public.turnos_fijos
  FOR EACH ROW EXECUTE FUNCTION public.set_turnos_fijos_updated_at();

-- 5. Tabla de excepciones ya existe (turnos_fijos_excepciones), no es necesario crearla
-- Verificar que tiene las columnas esperadas: id, turno_fijo_id, fecha, motivo, created_at ✓
