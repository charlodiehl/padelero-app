-- Migration: Player Advanced Stats Views
-- Date: 2026-04-15
-- Feature: PAD-212 — Estadísticas Avanzadas del Jugador (F30)
--
-- Nota: el esquema actual maneja partidos como 1v1 (player_winner_id, player_loser_id).
-- Las views de partner_stats requieren datos de F29 (partido_resultados con 4 jugadores).
-- Esta migración implementa lo que es computable con el esquema actual.

-- ============================================================
-- VIEW: player_stats_summary
-- Stats agregadas por jugador: partidos, winrate, racha actual
-- ============================================================
CREATE OR REPLACE VIEW public.player_stats_summary AS
WITH all_matches AS (
  SELECT
    player_winner_id AS user_id,
    'win'            AS result,
    winner_elo_after AS elo_after,
    played_at
  FROM public.match_results
  UNION ALL
  SELECT
    player_loser_id  AS user_id,
    'loss'           AS result,
    loser_elo_after  AS elo_after,
    played_at
  FROM public.match_results
),
ranked AS (
  SELECT
    user_id,
    result,
    elo_after,
    played_at,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY played_at DESC) AS rn
  FROM all_matches
),
-- Racha actual: cantidad de partidos consecutivos del mismo resultado desde el último
streak_base AS (
  SELECT
    user_id,
    result,
    played_at,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY played_at DESC)
      - ROW_NUMBER() OVER (PARTITION BY user_id, result ORDER BY played_at DESC) AS grp
  FROM all_matches
),
streak_calc AS (
  SELECT
    user_id,
    result AS streak_type,
    COUNT(*) AS streak_count
  FROM streak_base
  WHERE grp = 0
  GROUP BY user_id, result
),
latest_result AS (
  SELECT DISTINCT ON (user_id)
    user_id,
    result AS last_result
  FROM all_matches
  ORDER BY user_id, played_at DESC
),
aggregated AS (
  SELECT
    user_id,
    COUNT(*)                                               AS total_games,
    COUNT(*) FILTER (WHERE result = 'win')                 AS wins,
    COUNT(*) FILTER (WHERE result = 'loss')                AS losses,
    COUNT(*) FILTER (
      WHERE played_at >= NOW() - INTERVAL '30 days'
    )                                                      AS games_last_30,
    COUNT(*) FILTER (
      WHERE result = 'win'
        AND played_at >= NOW() - INTERVAL '30 days'
    )                                                      AS wins_last_30,
    COUNT(*) FILTER (
      WHERE played_at >= NOW() - INTERVAL '90 days'
    )                                                      AS games_last_90,
    COUNT(*) FILTER (
      WHERE result = 'win'
        AND played_at >= NOW() - INTERVAL '90 days'
    )                                                      AS wins_last_90
  FROM all_matches
  GROUP BY user_id
)
SELECT
  a.user_id,
  a.total_games,
  a.wins,
  a.losses,
  CASE WHEN a.total_games > 0
    THEN ROUND(a.wins::NUMERIC / a.total_games * 100, 1)
    ELSE 0
  END AS winrate,
  a.games_last_30,
  a.wins_last_30,
  CASE WHEN a.games_last_30 > 0
    THEN ROUND(a.wins_last_30::NUMERIC / a.games_last_30 * 100, 1)
    ELSE 0
  END AS winrate_last_30,
  a.games_last_90,
  a.wins_last_90,
  CASE WHEN a.games_last_90 > 0
    THEN ROUND(a.wins_last_90::NUMERIC / a.games_last_90 * 100, 1)
    ELSE 0
  END AS winrate_last_90,
  lr.last_result AS streak_type,
  COALESCE(sc.streak_count, 1) AS streak_count
FROM aggregated a
LEFT JOIN latest_result lr ON lr.user_id = a.user_id
LEFT JOIN streak_calc sc   ON sc.user_id = a.user_id
                           AND sc.streak_type = lr.last_result;

-- ============================================================
-- VIEW: player_h2h
-- Head-to-head entre dos jugadores
-- ============================================================
CREATE OR REPLACE VIEW public.player_h2h AS
SELECT
  player_winner_id AS player_a_id,
  player_loser_id  AS player_b_id,
  COUNT(*)         AS player_a_wins,
  0                AS player_b_wins,
  MAX(played_at)   AS last_match_at
FROM public.match_results
GROUP BY player_winner_id, player_loser_id

UNION ALL

SELECT
  player_loser_id  AS player_a_id,
  player_winner_id AS player_b_id,
  0                AS player_a_wins,
  COUNT(*)         AS player_b_wins,
  MAX(played_at)   AS last_match_at
FROM public.match_results
GROUP BY player_loser_id, player_winner_id;

-- ============================================================
-- VIEW: player_time_stats
-- Win rate por hora del día y día de semana
-- ============================================================
CREATE OR REPLACE VIEW public.player_time_stats AS
WITH match_times AS (
  SELECT
    player_winner_id AS user_id,
    'win'            AS result,
    EXTRACT(HOUR FROM played_at AT TIME ZONE 'America/Argentina/Buenos_Aires') AS hour_local,
    EXTRACT(DOW FROM played_at AT TIME ZONE 'America/Argentina/Buenos_Aires')  AS dow
  FROM public.match_results
  UNION ALL
  SELECT
    player_loser_id  AS user_id,
    'loss'           AS result,
    EXTRACT(HOUR FROM played_at AT TIME ZONE 'America/Argentina/Buenos_Aires') AS hour_local,
    EXTRACT(DOW FROM played_at AT TIME ZONE 'America/Argentina/Buenos_Aires')  AS dow
  FROM public.match_results
)
SELECT
  user_id,
  hour_local,
  dow,
  COUNT(*)                                       AS total_games,
  COUNT(*) FILTER (WHERE result = 'win')         AS wins,
  ROUND(
    COUNT(*) FILTER (WHERE result = 'win')::NUMERIC /
    NULLIF(COUNT(*), 0) * 100, 1
  )                                              AS winrate
FROM match_times
GROUP BY user_id, hour_local, dow;

-- ============================================================
-- VIEW: player_monthly_elo
-- ELO promedio por mes (últimos 12 meses)
-- ============================================================
CREATE OR REPLACE VIEW public.player_monthly_elo AS
WITH monthly_matches AS (
  SELECT
    player_winner_id AS user_id,
    DATE_TRUNC('month', played_at) AS month,
    winner_elo_after AS elo_after,
    COUNT(*) OVER (PARTITION BY player_winner_id, DATE_TRUNC('month', played_at)) AS games_in_month
  FROM public.match_results
  WHERE played_at >= NOW() - INTERVAL '12 months'
  UNION ALL
  SELECT
    player_loser_id  AS user_id,
    DATE_TRUNC('month', played_at) AS month,
    loser_elo_after  AS elo_after,
    COUNT(*) OVER (PARTITION BY player_loser_id, DATE_TRUNC('month', played_at)) AS games_in_month
  FROM public.match_results
  WHERE played_at >= NOW() - INTERVAL '12 months'
)
SELECT
  user_id,
  month,
  ROUND(AVG(elo_after), 0)  AS avg_elo,
  MAX(elo_after)             AS max_elo,
  COUNT(*)                   AS games_played,
  COUNT(*) FILTER (WHERE elo_after > LAG(elo_after) OVER (
    PARTITION BY user_id ORDER BY month
  ))                         AS approx_wins
FROM monthly_matches
GROUP BY user_id, month
ORDER BY user_id, month;

-- ============================================================
-- Índices de soporte para las views
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_match_results_winner_played
  ON public.match_results(player_winner_id, played_at DESC);

CREATE INDEX IF NOT EXISTS idx_match_results_loser_played
  ON public.match_results(player_loser_id, played_at DESC);

CREATE INDEX IF NOT EXISTS idx_match_results_h2h
  ON public.match_results(player_winner_id, player_loser_id, played_at DESC);
