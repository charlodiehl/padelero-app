-- Migración: Sistema de Membresías y Abonos (PAD-58)

-- Tabla de planes de membresía (creados por el club)
CREATE TABLE IF NOT EXISTS membership_plans (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id       UUID NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  sessions      INTEGER NOT NULL CHECK (sessions > 0),
  price_cents   INTEGER NOT NULL CHECK (price_cents >= 0),
  duration_days INTEGER NOT NULL DEFAULT 30 CHECK (duration_days > 0),
  active        BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_membership_plans_club ON membership_plans(club_id);

-- Tabla de pases adquiridos por jugadores
CREATE TABLE IF NOT EXISTS member_passes (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id            UUID NOT NULL REFERENCES membership_plans(id) ON DELETE RESTRICT,
  club_id            UUID NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
  sessions_remaining INTEGER NOT NULL CHECK (sessions_remaining >= 0),
  expires_at         DATE NOT NULL,
  status             TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'depleted')),
  purchased_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_member_passes_user ON member_passes(user_id);
CREATE INDEX idx_member_passes_club ON member_passes(club_id);
CREATE INDEX idx_member_passes_active ON member_passes(user_id, club_id, status) WHERE status = 'active';
