-- Migración: Formatos Americano y Mexicano (PAD-160)
-- Extiende el schema de torneos (PAD-59) con los nuevos formatos sociales

-- 1. Extender el CHECK constraint de tournaments.format
--    Incluir 'americano' y 'mexicano' además de los existentes
ALTER TABLE public.tournaments
  DROP CONSTRAINT IF EXISTS tournaments_format_check;

ALTER TABLE public.tournaments
  ADD CONSTRAINT tournaments_format_check
    CHECK (format IN ('single_elimination', 'double_elimination', 'round_robin', 'americano', 'mexicano'));

-- 2. Tabla de rondas Americano/Mexicano
--    Cada ronda tiene N/4 partidos (2 parejas por partido)
CREATE TABLE IF NOT EXISTS public.americano_rounds (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  ronda_numero  INTEGER NOT NULL,
  -- Pareja A: jugadores 1 y 2
  player1_id    UUID NOT NULL REFERENCES public.tournament_participants(id),
  player2_id    UUID NOT NULL REFERENCES public.tournament_participants(id),
  -- Pareja B: jugadores 3 y 4
  player3_id    UUID NOT NULL REFERENCES public.tournament_participants(id),
  player4_id    UUID NOT NULL REFERENCES public.tournament_participants(id),
  -- Puntaje de cada pareja en este partido
  score_a       INTEGER,  -- puntos pareja A (player1+player2)
  score_b       INTEGER,  -- puntos pareja B (player3+player4)
  cancha_id     TEXT,     -- identificador de cancha (libre, no FK por ahora)
  estado        TEXT NOT NULL DEFAULT 'pending'
                CHECK (estado IN ('pending', 'completed')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS americano_rounds_tournament_id_idx
  ON public.americano_rounds(tournament_id);
CREATE INDEX IF NOT EXISTS americano_rounds_ronda_numero_idx
  ON public.americano_rounds(tournament_id, ronda_numero);

CREATE TRIGGER americano_rounds_updated_at
  BEFORE UPDATE ON public.americano_rounds
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- 3. Tabla de standings (clasificación individual) para Americano/Mexicano
--    Se actualiza después de cada ronda completada
CREATE TABLE IF NOT EXISTS public.americano_standings (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id    UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  player_id        UUID NOT NULL REFERENCES public.tournament_participants(id),
  puntos           INTEGER NOT NULL DEFAULT 0,
  partidos_jugados INTEGER NOT NULL DEFAULT 0,
  games_won        INTEGER NOT NULL DEFAULT 0,   -- puntos ganados (juegos a favor)
  games_lost       INTEGER NOT NULL DEFAULT 0,   -- puntos perdidos (juegos en contra)
  posicion         INTEGER,                       -- se recalcula después de cada ronda
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, player_id)
);

CREATE INDEX IF NOT EXISTS americano_standings_tournament_id_idx
  ON public.americano_standings(tournament_id);
CREATE INDEX IF NOT EXISTS americano_standings_tournament_posicion_idx
  ON public.americano_standings(tournament_id, posicion);

CREATE TRIGGER americano_standings_updated_at
  BEFORE UPDATE ON public.americano_standings
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- 4. RLS — políticas permisivas (igual que el resto del schema, auth en fase 2)
ALTER TABLE public.americano_rounds    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.americano_standings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read americano_rounds"
  ON public.americano_rounds FOR SELECT USING (true);
CREATE POLICY "Anon insert americano_rounds"
  ON public.americano_rounds FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon update americano_rounds"
  ON public.americano_rounds FOR UPDATE USING (true);
CREATE POLICY "Anon delete americano_rounds"
  ON public.americano_rounds FOR DELETE USING (true);

CREATE POLICY "Public read americano_standings"
  ON public.americano_standings FOR SELECT USING (true);
CREATE POLICY "Anon insert americano_standings"
  ON public.americano_standings FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon update americano_standings"
  ON public.americano_standings FOR UPDATE USING (true);
