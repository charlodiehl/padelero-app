-- Widget de Reservas Embeddable (PAD-181)
-- Configuración y analytics del widget por club

-- Configuración del widget por club
CREATE TABLE IF NOT EXISTS club_widget_configs (
  club_id     TEXT PRIMARY KEY,         -- UUID del club (mismo id que en clubs.ts)
  club_slug   TEXT UNIQUE NOT NULL,     -- slug URL-friendly: "padelero-palermo"
  widget_enabled  BOOLEAN DEFAULT false NOT NULL,
  widget_config   JSONB DEFAULT '{
    "modo": "flotante",
    "color_primario": "#FFD700",
    "texto_boton": "Reservar cancha",
    "posicion": "bottom-right"
  }'::jsonb NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Sesiones del widget para analytics de conversión
CREATE TABLE IF NOT EXISTS widget_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id       TEXT NOT NULL,          -- Referencia lógica al club
  session_id    TEXT NOT NULL,          -- UUID generado en el browser
  referrer_url  TEXT,                   -- Dominio del sitio que embebió el widget
  converted     BOOLEAN DEFAULT false NOT NULL,
  cancha_id     TEXT,                   -- Se llena si el usuario seleccionó una cancha
  created_at    TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS widget_sessions_club_id_idx ON widget_sessions (club_id);
CREATE INDEX IF NOT EXISTS widget_sessions_created_at_idx ON widget_sessions (created_at DESC);

-- Vista de analytics por club
CREATE OR REPLACE VIEW widget_analytics_summary AS
SELECT
  cwc.club_id,
  cwc.club_slug,
  cwc.widget_enabled,
  COUNT(ws.id)                                          AS total_sessions,
  COUNT(ws.id) FILTER (WHERE ws.converted = true)       AS total_converted,
  CASE
    WHEN COUNT(ws.id) = 0 THEN 0
    ELSE ROUND(
      COUNT(ws.id) FILTER (WHERE ws.converted = true)::numeric
      / COUNT(ws.id)::numeric * 100,
      1
    )
  END                                                   AS conversion_rate,
  COUNT(ws.id) FILTER (
    WHERE ws.created_at >= NOW() - INTERVAL '7 days'
  )                                                     AS sessions_7d,
  COUNT(ws.id) FILTER (
    WHERE ws.created_at >= NOW() - INTERVAL '30 days'
  )                                                     AS sessions_30d,
  MAX(ws.created_at)                                    AS last_session_at
FROM club_widget_configs cwc
LEFT JOIN widget_sessions ws ON ws.club_id = cwc.club_id
GROUP BY cwc.club_id, cwc.club_slug, cwc.widget_enabled;

-- Función para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER club_widget_configs_updated_at
  BEFORE UPDATE ON club_widget_configs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
