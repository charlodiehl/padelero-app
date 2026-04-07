-- Migration: ELO Ranking System
-- Date: 2026-04-07
-- Feature: PAD-35 — Sistema de ranking ELO para jugadores de pádel

-- 1. Tabla de ratings ELO por jugador y club
CREATE TABLE IF NOT EXISTS public.player_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  club_id TEXT NOT NULL,                    -- club donde se generó el rating
  elo_rating INTEGER NOT NULL DEFAULT 1200, -- ELO inicial estándar
  games_played INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT 'libre'
    CHECK (category IN ('1ra', '2da', '3ra', 'libre')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, club_id)
);

-- 2. Tabla de resultados de partidos (para historial y recálculo)
CREATE TABLE IF NOT EXISTS public.match_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id TEXT NOT NULL,
  player_winner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  player_loser_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  winner_elo_before INTEGER NOT NULL,
  loser_elo_before INTEGER NOT NULL,
  winner_elo_after INTEGER NOT NULL,
  loser_elo_after INTEGER NOT NULL,
  elo_change INTEGER NOT NULL,              -- cuánto cambió (positivo = ganador ganó N puntos)
  category TEXT NOT NULL DEFAULT 'libre'
    CHECK (category IN ('1ra', '2da', '3ra', 'libre')),
  tournament_match_id UUID REFERENCES public.matches(id) ON DELETE SET NULL,
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Índices para queries frecuentes
CREATE INDEX IF NOT EXISTS idx_player_ratings_user ON public.player_ratings(user_id);
CREATE INDEX IF NOT EXISTS idx_player_ratings_club ON public.player_ratings(club_id);
CREATE INDEX IF NOT EXISTS idx_player_ratings_elo ON public.player_ratings(club_id, elo_rating DESC);
CREATE INDEX IF NOT EXISTS idx_player_ratings_category ON public.player_ratings(club_id, category, elo_rating DESC);
CREATE INDEX IF NOT EXISTS idx_match_results_club ON public.match_results(club_id);
CREATE INDEX IF NOT EXISTS idx_match_results_winner ON public.match_results(player_winner_id);
CREATE INDEX IF NOT EXISTS idx_match_results_loser ON public.match_results(player_loser_id);
CREATE INDEX IF NOT EXISTS idx_match_results_played_at ON public.match_results(played_at DESC);

-- 4. Trigger updated_at para player_ratings
-- (reutiliza función set_updated_at si ya existe, si no la crea)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER player_ratings_updated_at
  BEFORE UPDATE ON public.player_ratings
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

-- 5. RLS
ALTER TABLE public.player_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_results ENABLE ROW LEVEL SECURITY;

-- Lectura pública (leaderboard es público)
CREATE POLICY "Public read player_ratings"
  ON public.player_ratings FOR SELECT USING (true);

CREATE POLICY "Public read match_results"
  ON public.match_results FOR SELECT USING (true);

-- Escritura solo desde service_role (el servidor actualiza ELO)
CREATE POLICY "Service insert player_ratings"
  ON public.player_ratings FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service update player_ratings"
  ON public.player_ratings FOR UPDATE
  USING (auth.role() = 'service_role');

CREATE POLICY "Service insert match_results"
  ON public.match_results FOR INSERT
  WITH CHECK (auth.role() = 'service_role');
