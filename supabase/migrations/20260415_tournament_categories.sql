-- ============================================================
-- PAD-203: Torneos por Categorías y Niveles ELO
-- Migración: tablas y funciones para soporte de categorías ELO
-- ============================================================

-- 1. Tabla principal de categorías de torneo
CREATE TABLE IF NOT EXISTS torneo_categorias (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  torneo_id           UUID NOT NULL REFERENCES torneos(id) ON DELETE CASCADE,
  nombre              TEXT NOT NULL,                    -- ej: "1ra Categoría", "2da Categoría"
  elo_min             INTEGER,                          -- NULL = sin mínimo
  elo_max             INTEGER,                          -- NULL = sin máximo
  max_parejas         INTEGER NOT NULL DEFAULT 16,
  precio_inscripcion  NUMERIC(10,2) NOT NULL DEFAULT 0,
  estado              TEXT NOT NULL DEFAULT 'open'      -- open | closed | full
                      CHECK (estado IN ('open','closed','full')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_torneo_categorias_torneo_id
  ON torneo_categorias(torneo_id);

-- 2. Agregar campo categoria_id a torneo_inscripciones
ALTER TABLE torneo_inscripciones
  ADD COLUMN IF NOT EXISTS categoria_id UUID
  REFERENCES torneo_categorias(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_torneo_inscripciones_categoria_id
  ON torneo_inscripciones(categoria_id);

-- 3. Tabla de historial / ratings ELO por jugador
--    (prerequisito para F4 — se crea aquí para que F27 pueda validar ELO)
CREATE TABLE IF NOT EXISTS jugador_elo (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  elo         INTEGER NOT NULL DEFAULT 1200,
  partidas    INTEGER NOT NULL DEFAULT 0,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(usuario_id)
);

CREATE INDEX IF NOT EXISTS idx_jugador_elo_usuario_id
  ON jugador_elo(usuario_id);

-- 4. Función: obtener ELO actual de un jugador (default 1200 si no tiene)
CREATE OR REPLACE FUNCTION get_player_elo(p_usuario_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(
    (SELECT elo FROM jugador_elo WHERE usuario_id = p_usuario_id),
    1200
  );
$$;

-- 5. Función: validar si un jugador califica para una categoría según su ELO
CREATE OR REPLACE FUNCTION validate_player_elo_for_category(
  p_usuario_id  UUID,
  p_categoria_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_elo     INTEGER;
  v_elo_min INTEGER;
  v_elo_max INTEGER;
BEGIN
  -- ELO actual del jugador
  v_elo := get_player_elo(p_usuario_id);

  -- Límites de la categoría
  SELECT elo_min, elo_max
    INTO v_elo_min, v_elo_max
    FROM torneo_categorias
   WHERE id = p_categoria_id;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  -- Validar rango: NULL = sin restricción
  IF v_elo_min IS NOT NULL AND v_elo < v_elo_min THEN
    RETURN FALSE;
  END IF;

  IF v_elo_max IS NOT NULL AND v_elo > v_elo_max THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END;
$$;

-- 6. Vista: clasificación por categoría
CREATE OR REPLACE VIEW torneo_category_standings AS
SELECT
  tc.id                       AS categoria_id,
  tc.torneo_id,
  tc.nombre                   AS categoria_nombre,
  ti.id                       AS inscripcion_id,
  ti.usuario_id,
  ti.companero_nombre,
  ti.estado                   AS estado_inscripcion,
  ti.pareja_key,
  ti.seed,
  get_player_elo(ti.usuario_id) AS elo_jugador_1
FROM torneo_categorias tc
JOIN torneo_inscripciones ti
  ON ti.categoria_id = tc.id
 AND ti.estado = 'inscripto';

-- 7. Función: cerrar automáticamente una categoría cuando llega al cupo máximo
CREATE OR REPLACE FUNCTION check_category_capacity()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_count     INTEGER;
  v_max       INTEGER;
BEGIN
  IF NEW.categoria_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*), tc.max_parejas
    INTO v_count, v_max
    FROM torneo_inscripciones ti
    JOIN torneo_categorias tc ON tc.id = ti.categoria_id
   WHERE ti.categoria_id = NEW.categoria_id
     AND ti.estado = 'inscripto'
   GROUP BY tc.max_parejas;

  IF v_count >= v_max THEN
    UPDATE torneo_categorias
       SET estado = 'full'
     WHERE id = NEW.categoria_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_check_category_capacity ON torneo_inscripciones;
CREATE TRIGGER trg_check_category_capacity
  AFTER INSERT OR UPDATE ON torneo_inscripciones
  FOR EACH ROW
  EXECUTE FUNCTION check_category_capacity();

-- 8. Trigger: updated_at automático en torneo_categorias
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_torneo_categorias_updated_at ON torneo_categorias;
CREATE TRIGGER trg_torneo_categorias_updated_at
  BEFORE UPDATE ON torneo_categorias
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
