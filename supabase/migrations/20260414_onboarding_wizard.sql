-- Migration: Onboarding Wizard (Feature 15 / PAD-163)
-- Agrega campos necesarios para el wizard de onboarding de clubes nuevos

-- 1. Tabla de clubes (si no existe)
CREATE TABLE IF NOT EXISTS clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  city TEXT,
  province TEXT,
  phone TEXT,
  logo_url TEXT,
  description TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Si la tabla clubs ya existe, agregar columna onboarding_completed
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT false;

-- 3. Tabla de canchas del club
CREATE TABLE IF NOT EXISTS club_courts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  court_type TEXT NOT NULL CHECK (court_type IN ('indoor', 'outdoor', 'cubierta')),
  surface TEXT NOT NULL CHECK (surface IN ('cristal', 'moquette', 'cemento')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Tabla de horarios del club
CREATE TABLE IF NOT EXISTS club_hours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Domingo, 1=Lunes...6=Sábado
  open_time TIME NOT NULL,
  close_time TIME NOT NULL,
  is_open BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(club_id, day_of_week)
);

-- 5. Tabla de precios del club
CREATE TABLE IF NOT EXISTS club_pricing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  price_per_hour NUMERIC(10, 2) NOT NULL,
  peak_price_per_hour NUMERIC(10, 2),
  peak_start_time TIME,
  peak_end_time TIME,
  member_price_per_hour NUMERIC(10, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(club_id)
);

-- 6. Tabla de configuración MercadoPago del club (Feature 11)
CREATE TABLE IF NOT EXISTS club_mp_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  public_key TEXT NOT NULL,
  access_token TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(club_id)
);

-- 7. Tabla de progreso del onboarding
CREATE TABLE IF NOT EXISTS club_onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  step_completed INTEGER NOT NULL CHECK (step_completed BETWEEN 1 AND 5),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(club_id, step_completed)
);

-- 8. Índices útiles
CREATE INDEX IF NOT EXISTS idx_clubs_onboarding ON clubs(onboarding_completed);
CREATE INDEX IF NOT EXISTS idx_club_courts_club_id ON club_courts(club_id);
CREATE INDEX IF NOT EXISTS idx_club_hours_club_id ON club_hours(club_id);
CREATE INDEX IF NOT EXISTS idx_club_onboarding_progress_club_id ON club_onboarding_progress(club_id);

-- 9. RLS (Row Level Security) básico — ajustar según auth en el futuro
ALTER TABLE clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_pricing ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_mp_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE club_onboarding_progress ENABLE ROW LEVEL SECURITY;

-- Políticas permisivas para anon (temporales — ajustar cuando se implemente auth)
CREATE POLICY IF NOT EXISTS "allow_all_clubs" ON clubs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_club_courts" ON club_courts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_club_hours" ON club_hours FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_club_pricing" ON club_pricing FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_club_mp_config" ON club_mp_config FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "allow_all_club_onboarding_progress" ON club_onboarding_progress FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
