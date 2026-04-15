-- Migration: Busco Partido (PAD-209)
-- Tablas para matching social entre jugadores

-- Tabla principal de publicaciones de búsqueda de partido
CREATE TABLE IF NOT EXISTS party_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creador_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  club_id UUID REFERENCES canchas(id) ON DELETE SET NULL,  -- nullable: puede ser por zona
  ciudad TEXT NOT NULL,
  zona TEXT,  -- barrio/zona cuando no hay club específico
  fecha DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  nivel_elo_min INTEGER,
  nivel_elo_max INTEGER,
  jugadores_necesarios INTEGER NOT NULL CHECK (jugadores_necesarios BETWEEN 1 AND 3),
  jugadores_actuales UUID[] NOT NULL DEFAULT '{}',
  estado TEXT NOT NULL DEFAULT 'open' CHECK (estado IN ('open', 'full', 'cancelled', 'played')),
  reserva_id UUID,  -- FK a reservas si ya tienen cancha
  aprobacion_manual BOOLEAN NOT NULL DEFAULT false,
  mensaje TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expira_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT expira_after_partido CHECK (expira_at >= (fecha + hora_inicio)::TIMESTAMPTZ)
);

-- Tabla de uniones a partidos
CREATE TABLE IF NOT EXISTS party_joins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES party_posts(id) ON DELETE CASCADE,
  jugador_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  estado TEXT NOT NULL DEFAULT 'pending' CHECK (estado IN ('pending', 'accepted', 'rejected')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(post_id, jugador_id)
);

-- View con perfiles y ELO de cada jugador en el partido
CREATE OR REPLACE VIEW party_posts_with_players AS
SELECT
  pp.*,
  -- Datos del creador
  u.raw_user_meta_data->>'full_name'   AS creador_nombre,
  u.raw_user_meta_data->>'avatar_url'  AS creador_avatar,
  -- Conteo de jugadores aceptados
  (
    SELECT COUNT(*) FROM party_joins pj
    WHERE pj.post_id = pp.id AND pj.estado = 'accepted'
  ) AS jugadores_aceptados_count,
  -- Array de joins aceptados
  (
    SELECT json_agg(json_build_object(
      'jugador_id', pj.jugador_id,
      'nombre', ju.raw_user_meta_data->>'full_name',
      'avatar', ju.raw_user_meta_data->>'avatar_url',
      'joined_at', pj.joined_at
    ))
    FROM party_joins pj
    JOIN auth.users ju ON ju.id = pj.jugador_id
    WHERE pj.post_id = pp.id AND pj.estado = 'accepted'
  ) AS jugadores_unidos
FROM party_posts pp
JOIN auth.users u ON u.id = pp.creador_id;

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_party_posts_ciudad ON party_posts(ciudad);
CREATE INDEX IF NOT EXISTS idx_party_posts_fecha ON party_posts(fecha);
CREATE INDEX IF NOT EXISTS idx_party_posts_estado ON party_posts(estado);
CREATE INDEX IF NOT EXISTS idx_party_posts_creador ON party_posts(creador_id);
CREATE INDEX IF NOT EXISTS idx_party_joins_post ON party_joins(post_id);
CREATE INDEX IF NOT EXISTS idx_party_joins_jugador ON party_joins(jugador_id);

-- RLS (Row Level Security)
ALTER TABLE party_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE party_joins ENABLE ROW LEVEL SECURITY;

-- party_posts: todos pueden ver las publicaciones open/full
CREATE POLICY "party_posts_select" ON party_posts
  FOR SELECT USING (estado IN ('open', 'full') AND expira_at > now());

-- party_posts: solo el creador puede ver sus propias canceladas/jugadas
CREATE POLICY "party_posts_own" ON party_posts
  FOR ALL USING (auth.uid() = creador_id);

-- party_joins: cada jugador ve sus propios joins
CREATE POLICY "party_joins_own" ON party_joins
  FOR ALL USING (auth.uid() = jugador_id);

-- party_joins: el creador del post puede ver todos los joins de su post
CREATE POLICY "party_joins_creador" ON party_joins
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM party_posts pp
      WHERE pp.id = post_id AND pp.creador_id = auth.uid()
    )
  );
