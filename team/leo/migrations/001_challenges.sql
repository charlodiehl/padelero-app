-- Migration PAD-155: Sistema de Invitaciones y Desafíos entre Jugadores
-- Fecha: 2026-04-14

-- Tabla de desafíos entre jugadores
CREATE TABLE IF NOT EXISTS challenges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenger_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  challenged_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  club_id UUID REFERENCES clubs(id) ON DELETE SET NULL,
  fecha_propuesta DATE NOT NULL,
  hora_propuesta TIME NOT NULL,
  cancha_id UUID REFERENCES canchas(id) ON DELETE SET NULL,
  mensaje TEXT,
  estado TEXT NOT NULL DEFAULT 'pending'
    CHECK (estado IN ('pending', 'accepted', 'rejected', 'expired', 'played')),
  resultado_challenge_id UUID, -- FK a challenge_results (se agrega luego)
  reserva_id UUID REFERENCES reservas(id) ON DELETE SET NULL,
  expira_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_challenge CHECK (challenger_id != challenged_id)
);

-- Tabla de resultados de desafíos
CREATE TABLE IF NOT EXISTS challenge_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id UUID NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  ganador_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  perdedor_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score TEXT,
  elo_delta_ganador INT NOT NULL DEFAULT 0,
  elo_delta_perdedor INT NOT NULL DEFAULT 0,
  played_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- FK inversa: challenges.resultado_challenge_id -> challenge_results
ALTER TABLE challenges
  ADD CONSTRAINT fk_challenges_resultado
  FOREIGN KEY (resultado_challenge_id)
  REFERENCES challenge_results(id)
  ON DELETE SET NULL;

-- Índices
CREATE INDEX IF NOT EXISTS idx_challenges_challenger ON challenges(challenger_id);
CREATE INDEX IF NOT EXISTS idx_challenges_challenged ON challenges(challenged_id);
CREATE INDEX IF NOT EXISTS idx_challenges_estado ON challenges(estado);
CREATE INDEX IF NOT EXISTS idx_challenges_expira ON challenges(expira_at) WHERE estado = 'pending';
CREATE INDEX IF NOT EXISTS idx_challenge_results_challenge ON challenge_results(challenge_id);

-- Función para marcar desafíos pendientes como expirados
CREATE OR REPLACE FUNCTION expire_pending_challenges()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE challenges
  SET estado = 'expired', updated_at = NOW()
  WHERE estado = 'pending'
    AND expira_at < NOW();
END;
$$;

-- Trigger para updated_at automático
CREATE OR REPLACE FUNCTION update_challenges_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_challenges_updated_at
  BEFORE UPDATE ON challenges
  FOR EACH ROW
  EXECUTE FUNCTION update_challenges_updated_at();

-- Row Level Security (RLS)
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_results ENABLE ROW LEVEL SECURITY;

-- Jugadores pueden ver desafíos donde son challenger o challenged
CREATE POLICY "challenges_select" ON challenges
  FOR SELECT USING (
    auth.uid() = challenger_id OR auth.uid() = challenged_id
  );

-- Solo el challenger puede crear un desafío
CREATE POLICY "challenges_insert" ON challenges
  FOR INSERT WITH CHECK (auth.uid() = challenger_id);

-- El challenged puede actualizar estado (accept/reject), el challenger puede ver
CREATE POLICY "challenges_update" ON challenges
  FOR UPDATE USING (
    auth.uid() = challenger_id OR auth.uid() = challenged_id
  );

-- Ambos jugadores pueden ver resultados
CREATE POLICY "challenge_results_select" ON challenge_results
  FOR SELECT USING (
    auth.uid() = ganador_id OR auth.uid() = perdedor_id
  );

-- Service role puede hacer todo (para las API routes)
CREATE POLICY "challenges_service_all" ON challenges
  FOR ALL USING (current_setting('role') = 'service_role');

CREATE POLICY "challenge_results_service_all" ON challenge_results
  FOR ALL USING (current_setting('role') = 'service_role');
