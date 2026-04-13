-- Migración: Torneo con Bracket Automático (PAD-59)
-- Extiende el schema base de tournament_fixtures (20260401)

-- 1. Agregar user_id y eliminated_at a tournament_participants
ALTER TABLE public.tournament_participants
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS eliminated_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS tournament_participants_user_id_idx
  ON public.tournament_participants(user_id);

-- 2. Agregar played_at a matches (renombrado como tournament_matches en la app)
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS played_at TIMESTAMPTZ;

-- 3. Agregar status transition support a tournaments
-- El status ya existe con check constraint: draft | open | in_progress | completed | cancelled
-- Cambiamos el label de estados para el flujo del issue:
--   inscripción → en curso → finalizado
-- Mapeamos: open = inscripción, in_progress = en curso, completed = finalizado

-- 4. Policy de update para tournament_participants (RLS)
CREATE POLICY IF NOT EXISTS "Anon update participants"
  ON public.tournament_participants FOR UPDATE USING (true);

-- 5. Policy de update para tournaments
CREATE POLICY IF NOT EXISTS "Anon update tournaments"
  ON public.tournaments FOR UPDATE USING (true);
