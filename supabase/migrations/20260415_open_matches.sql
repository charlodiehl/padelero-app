-- Migration: Partidos Abiertos (Open Matches) — PAD-241
-- Feature 35: permite abrir una reserva a otros jugadores para completar un partido

-- ===================================================
-- TABLA: open_matches
-- ===================================================
CREATE TABLE IF NOT EXISTS open_matches (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reserva_id            UUID NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
  organizador_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  club_id               UUID NOT NULL,
  nivel_elo_min         INTEGER NOT NULL DEFAULT 0,
  nivel_elo_max         INTEGER NOT NULL DEFAULT 9999,
  modalidad             TEXT NOT NULL CHECK (modalidad IN ('amistoso', 'competitivo')),
  precio_por_jugador_ars NUMERIC(10, 2) NOT NULL DEFAULT 0,
  lugares_totales       INTEGER NOT NULL DEFAULT 4 CHECK (lugares_totales IN (4)),
  estado                TEXT NOT NULL DEFAULT 'abierto' CHECK (estado IN ('abierto', 'completo', 'cancelado')),
  moderacion_activa     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para búsqueda de partidos abiertos
CREATE INDEX IF NOT EXISTS idx_open_matches_estado       ON open_matches(estado);
CREATE INDEX IF NOT EXISTS idx_open_matches_club_id      ON open_matches(club_id);
CREATE INDEX IF NOT EXISTS idx_open_matches_organizador  ON open_matches(organizador_id);
CREATE INDEX IF NOT EXISTS idx_open_matches_created_at   ON open_matches(created_at DESC);

-- ===================================================
-- TABLA: open_match_players
-- ===================================================
CREATE TABLE IF NOT EXISTS open_match_players (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  open_match_id   UUID NOT NULL REFERENCES open_matches(id) ON DELETE CASCADE,
  jugador_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  estado          TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'confirmado', 'rechazado')),
  mp_payment_id   TEXT,
  paid_at         TIMESTAMPTZ,
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (open_match_id, jugador_id)
);

CREATE INDEX IF NOT EXISTS idx_omp_open_match_id ON open_match_players(open_match_id);
CREATE INDEX IF NOT EXISTS idx_omp_jugador_id    ON open_match_players(jugador_id);
CREATE INDEX IF NOT EXISTS idx_omp_estado        ON open_match_players(estado);

-- ===================================================
-- RLS: Row Level Security
-- ===================================================
ALTER TABLE open_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE open_match_players ENABLE ROW LEVEL SECURITY;

-- Cualquiera puede ver partidos abiertos
CREATE POLICY "open_matches_select_all"
  ON open_matches FOR SELECT
  USING (true);

-- Solo el organizador puede insertar
CREATE POLICY "open_matches_insert_organizador"
  ON open_matches FOR INSERT
  WITH CHECK (auth.uid() = organizador_id);

-- Solo el organizador puede actualizar/cancelar
CREATE POLICY "open_matches_update_organizador"
  ON open_matches FOR UPDATE
  USING (auth.uid() = organizador_id);

-- Jugadores confirmados pueden ver a sus compañeros (datos de contacto)
CREATE POLICY "omp_select_confirmed"
  ON open_match_players FOR SELECT
  USING (
    estado = 'confirmado'
    OR jugador_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM open_matches om
      WHERE om.id = open_match_id AND om.organizador_id = auth.uid()
    )
  );

-- Cualquier usuario autenticado puede solicitar unirse
CREATE POLICY "omp_insert_auth"
  ON open_match_players FOR INSERT
  WITH CHECK (auth.uid() = jugador_id);

-- Organizador puede aprobar/rechazar; el jugador puede retirar su solicitud
CREATE POLICY "omp_update_organizador_or_player"
  ON open_match_players FOR UPDATE
  USING (
    jugador_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM open_matches om
      WHERE om.id = open_match_id AND om.organizador_id = auth.uid()
    )
  );

-- ===================================================
-- TRIGGER: auto-completar partido cuando hay 4 jugadores confirmados
-- ===================================================
CREATE OR REPLACE FUNCTION fn_check_match_complete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  v_confirmados INTEGER;
  v_totales INTEGER;
BEGIN
  SELECT COUNT(*), om.lugares_totales
  INTO v_confirmados, v_totales
  FROM open_match_players omp
  JOIN open_matches om ON om.id = omp.open_match_id
  WHERE omp.open_match_id = NEW.open_match_id
    AND omp.estado = 'confirmado'
  GROUP BY om.lugares_totales;

  IF v_confirmados >= v_totales THEN
    UPDATE open_matches
    SET estado = 'completo', updated_at = NOW()
    WHERE id = NEW.open_match_id AND estado = 'abierto';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_check_match_complete
  AFTER INSERT OR UPDATE OF estado ON open_match_players
  FOR EACH ROW
  WHEN (NEW.estado = 'confirmado')
  EXECUTE FUNCTION fn_check_match_complete();

-- ===================================================
-- TRIGGER: updated_at automático
-- ===================================================
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_open_matches_updated_at
  BEFORE UPDATE ON open_matches
  FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();
