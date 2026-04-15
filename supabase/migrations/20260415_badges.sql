-- PAD-216: Logros y Badges (Gamificación del Jugador)
-- Migration: create badge_definitions, player_badges tables + check_and_award_badges function

-- ============================================================
-- ENUMS
-- ============================================================

DO $$ BEGIN
  CREATE TYPE badge_categoria AS ENUM ('partidos', 'elo', 'torneos', 'social', 'club');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE badge_rareza AS ENUM ('common', 'rare', 'epic', 'legendary');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ============================================================
-- badge_definitions
-- ============================================================

CREATE TABLE IF NOT EXISTS badge_definitions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text NOT NULL UNIQUE,
  nombre      text NOT NULL,
  descripcion text NOT NULL,
  icono_emoji text NOT NULL,
  categoria   badge_categoria NOT NULL,
  criterio    jsonb NOT NULL DEFAULT '{}',
  rareza      badge_rareza NOT NULL DEFAULT 'common',
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- player_badges
-- ============================================================

CREATE TABLE IF NOT EXISTS player_badges (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jugador_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id    uuid NOT NULL REFERENCES badge_definitions(id) ON DELETE CASCADE,
  earned_at   timestamptz NOT NULL DEFAULT now(),
  notificado  boolean NOT NULL DEFAULT false,
  UNIQUE (jugador_id, badge_id)
);

CREATE INDEX IF NOT EXISTS player_badges_jugador_id_idx ON player_badges (jugador_id);
CREATE INDEX IF NOT EXISTS player_badges_notificado_idx ON player_badges (notificado) WHERE notificado = false;

-- ============================================================
-- Seed: catálogo inicial de badges
-- ============================================================

INSERT INTO badge_definitions (slug, nombre, descripcion, icono_emoji, categoria, criterio, rareza) VALUES

  -- Hitos de partidos
  ('primer-partido',  'Primer Partido',   'Jugaste tu primer partido en Padelero',         '🏅', 'partidos', '{"tipo": "total_partidos",  "valor": 1}',  'common'),
  ('primera-victoria','Primera Victoria', 'Ganaste tu primer partido',                     '⚡', 'partidos', '{"tipo": "total_victorias", "valor": 1}',  'common'),
  ('racha-5',         'Racha de 5',       '5 victorias consecutivas',                      '🔥', 'partidos', '{"tipo": "racha_victorias", "valor": 5}',  'rare'),
  ('racha-10',        'Racha de 10',      '10 victorias consecutivas',                     '💫', 'partidos', '{"tipo": "racha_victorias", "valor": 10}', 'epic'),
  ('50-partidos',     '50 Partidos',      'Completaste 50 partidos',                       '🎯', 'partidos', '{"tipo": "total_partidos",  "valor": 50}', 'rare'),
  ('100-partidos',    '100 Partidos',     'Completaste 100 partidos',                      '🏆', 'partidos', '{"tipo": "total_partidos",  "valor": 100}','epic'),
  ('centenario',      'Centenario',       '100 victorias acumuladas',                      '🌟', 'partidos', '{"tipo": "total_victorias", "valor": 100}','legendary'),

  -- Hitos de ELO
  ('primer-ascenso',  'Primer Ascenso',   'Subiste de categoría ELO por primera vez',      '📈', 'elo', '{"tipo": "ascenso_categoria", "valor": 1}',   'common'),
  ('elo-1300',        'Nivel 1300',       'Alcanzaste ELO 1300',                           '🥉', 'elo', '{"tipo": "elo_minimo",        "valor": 1300}', 'common'),
  ('elo-1400',        'Nivel 1400',       'Alcanzaste ELO 1400',                           '🥈', 'elo', '{"tipo": "elo_minimo",        "valor": 1400}', 'rare'),
  ('elo-1500',        'Nivel 1500',       'Alcanzaste ELO 1500',                           '🥇', 'elo', '{"tipo": "elo_minimo",        "valor": 1500}', 'epic'),
  ('elite-1600',      'Elite 1600',       'Alcanzaste ELO 1600',                           '👑', 'elo', '{"tipo": "elo_minimo",        "valor": 1600}', 'legendary'),

  -- Hitos de torneos
  ('primer-torneo',   'Primer Torneo',    'Participaste en tu primer torneo',              '🎾', 'torneos', '{"tipo": "total_torneos",    "valor": 1}',    'common'),
  ('campeon',         'Campeón',          'Ganaste un torneo',                             '🏆', 'torneos', '{"tipo": "torneos_ganados",  "valor": 1}',    'epic'),
  ('3-torneos',       '3 Torneos',        'Participaste en 3 torneos',                     '🔄', 'torneos', '{"tipo": "total_torneos",    "valor": 3}',    'rare'),
  ('americano-master','Americano Master', 'Ganaste un torneo Americano',                   '🌎', 'torneos', '{"tipo": "americano_ganado", "valor": 1}',    'legendary'),

  -- Hitos sociales
  ('primer-companero','Primer Compañero', 'Jugaste con 10 compañeros distintos',           '👥', 'social', '{"tipo": "companeros_distintos", "valor": 10}', 'rare'),
  ('social-player',   'Social Player',    'Te sumaste a 5 partidos de Busco Partido',      '🤝', 'social', '{"tipo": "busco_partido",        "valor": 5}',  'common'),
  ('resenador',       'Reseñador',        'Escribiste tu primera reseña de un club',       '⭐', 'social', '{"tipo": "resenas",              "valor": 1}',  'common'),
  ('embajador',       'Embajador',        'Referiste a 5 amigos',                          '📣', 'social', '{"tipo": "referidos",            "valor": 5}',  'epic'),

  -- Hitos de club
  ('club-fiel',       'Club Fiel',        'Reservaste en el mismo club 10 veces',          '🏟️', 'club', '{"tipo": "reservas_mismo_club",  "valor": 10}', 'rare'),
  ('explorador',      'Explorador',       'Jugaste en 5 clubes distintos',                 '🌍', 'club', '{"tipo": "clubes_distintos",     "valor": 5}',  'rare'),
  ('noctambulo',      'Noctámbulo',       'Jugaste 10 partidos después de las 21h',        '🌙', 'club', '{"tipo": "partidos_noche",       "valor": 10}', 'rare'),
  ('madrugador',      'Madrugador',       'Jugaste 10 partidos antes de las 9h',           '☀️', 'club', '{"tipo": "partidos_manana",      "valor": 10}', 'rare')

ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- check_and_award_badges(player_id uuid)
-- Evalúa todos los criterios y otorga badges pendientes.
-- Retorna los badge_ids recién otorgados.
-- ============================================================

CREATE OR REPLACE FUNCTION check_and_award_badges(p_player_id uuid)
RETURNS SETOF uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_badge        badge_definitions;
  v_criterio     jsonb;
  v_tipo         text;
  v_valor        int;
  v_count        int;
  v_elo          int;
  v_awarded      uuid;
BEGIN
  -- Stats del jugador (calculadas al vuelo)
  FOR v_badge IN SELECT * FROM badge_definitions LOOP
    -- Skip si ya tiene el badge
    CONTINUE WHEN EXISTS (
      SELECT 1 FROM player_badges
      WHERE jugador_id = p_player_id AND badge_id = v_badge.id
    );

    v_criterio := v_badge.criterio;
    v_tipo     := v_criterio->>'tipo';
    v_valor    := (v_criterio->>'valor')::int;

    v_count := 0;

    CASE v_tipo

      WHEN 'total_partidos' THEN
        SELECT COUNT(*) INTO v_count
        FROM challenge_results
        WHERE player_id = p_player_id;

      WHEN 'total_victorias' THEN
        SELECT COUNT(*) INTO v_count
        FROM challenge_results
        WHERE player_id = p_player_id AND resultado = 'victoria';

      WHEN 'racha_victorias' THEN
        -- Racha actual de victorias consecutivas
        WITH resultados AS (
          SELECT resultado,
                 ROW_NUMBER() OVER (ORDER BY created_at DESC) AS rn
          FROM challenge_results
          WHERE player_id = p_player_id
        ),
        racha AS (
          SELECT COUNT(*) AS cnt
          FROM resultados
          WHERE rn <= (
            SELECT MIN(rn) - 1
            FROM resultados
            WHERE resultado != 'victoria'
          ) OR NOT EXISTS (
            SELECT 1 FROM resultados WHERE resultado != 'victoria'
          )
        )
        SELECT COALESCE((SELECT cnt FROM racha), 0) INTO v_count;

      WHEN 'elo_minimo' THEN
        SELECT COALESCE(MAX(elo_nuevo), 0) INTO v_count
        FROM elo_history
        WHERE jugador_id = p_player_id;

      WHEN 'ascenso_categoria' THEN
        SELECT COUNT(*) INTO v_count
        FROM elo_history
        WHERE jugador_id = p_player_id AND categoria_nueva IS DISTINCT FROM categoria_anterior;

      WHEN 'total_torneos' THEN
        SELECT COUNT(*) INTO v_count
        FROM tournament_registrations
        WHERE player_id = p_player_id;

      WHEN 'torneos_ganados' THEN
        SELECT COUNT(*) INTO v_count
        FROM tournament_registrations
        WHERE player_id = p_player_id AND posicion = 1;

      WHEN 'americano_ganado' THEN
        SELECT COUNT(*) INTO v_count
        FROM tournament_registrations tr
        JOIN tournaments t ON t.id = tr.tournament_id
        WHERE tr.player_id = p_player_id AND tr.posicion = 1 AND t.tipo = 'americano';

      WHEN 'companeros_distintos' THEN
        SELECT COUNT(DISTINCT compañero_id) INTO v_count
        FROM challenge_results
        WHERE player_id = p_player_id;

      WHEN 'busco_partido' THEN
        SELECT COUNT(*) INTO v_count
        FROM challenge_results
        WHERE player_id = p_player_id AND origen = 'busco_partido';

      WHEN 'resenas' THEN
        SELECT COUNT(*) INTO v_count
        FROM club_reviews
        WHERE jugador_id = p_player_id;

      WHEN 'referidos' THEN
        SELECT COUNT(*) INTO v_count
        FROM referrals
        WHERE referrer_id = p_player_id AND status = 'completed';

      WHEN 'reservas_mismo_club' THEN
        SELECT MAX(cnt) INTO v_count
        FROM (
          SELECT COUNT(*) AS cnt
          FROM reservas
          WHERE jugador_id = p_player_id
          GROUP BY club_id
        ) sub;

      WHEN 'clubes_distintos' THEN
        SELECT COUNT(DISTINCT club_id) INTO v_count
        FROM reservas
        WHERE jugador_id = p_player_id;

      WHEN 'partidos_noche' THEN
        SELECT COUNT(*) INTO v_count
        FROM challenge_results cr
        WHERE cr.player_id = p_player_id
          AND EXTRACT(HOUR FROM cr.created_at) >= 21;

      WHEN 'partidos_manana' THEN
        SELECT COUNT(*) INTO v_count
        FROM challenge_results cr
        WHERE cr.player_id = p_player_id
          AND EXTRACT(HOUR FROM cr.created_at) < 9;

      ELSE
        v_count := 0;

    END CASE;

    -- Otorgar si cumple el criterio
    IF v_count >= v_valor THEN
      INSERT INTO player_badges (jugador_id, badge_id)
      VALUES (p_player_id, v_badge.id)
      ON CONFLICT (jugador_id, badge_id) DO NOTHING
      RETURNING id INTO v_awarded;

      IF v_awarded IS NOT NULL THEN
        RETURN NEXT v_badge.id;
      END IF;
    END IF;

  END LOOP;

  RETURN;
END;
$$;

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE badge_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_badges ENABLE ROW LEVEL SECURITY;

-- badge_definitions: lectura pública, escritura solo service role
CREATE POLICY "badge_definitions_read_all"
  ON badge_definitions FOR SELECT USING (true);

-- player_badges: cada usuario ve sus propios badges; service role puede insertar
CREATE POLICY "player_badges_read_own"
  ON player_badges FOR SELECT
  USING (jugador_id = auth.uid());

CREATE POLICY "player_badges_insert_service"
  ON player_badges FOR INSERT
  WITH CHECK (true);  -- Solo service role debe insertar (via check_and_award_badges SECURITY DEFINER)

-- ============================================================
-- Grant
-- ============================================================

GRANT SELECT ON badge_definitions TO anon, authenticated;
GRANT SELECT ON player_badges TO authenticated;
GRANT EXECUTE ON FUNCTION check_and_award_badges(uuid) TO authenticated;
