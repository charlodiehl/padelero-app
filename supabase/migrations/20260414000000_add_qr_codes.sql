-- Migration: QR Codes por Cancha (PAD-177)
-- Agrega qr_slug a canchas, crea tabla qr_scans y view qr_analytics_summary

-- 1. Agregar qr_slug a canchas
ALTER TABLE canchas
  ADD COLUMN IF NOT EXISTS qr_slug TEXT UNIQUE;

-- Generar slugs para canchas existentes (club_id corto + numero)
UPDATE canchas
SET qr_slug = CONCAT(
  LOWER(REPLACE(CAST(club_id AS TEXT), '-', '')),
  '-',
  CAST(numero AS TEXT)
)
WHERE qr_slug IS NULL;

-- Hacer qr_slug NOT NULL después del backfill
ALTER TABLE canchas
  ALTER COLUMN qr_slug SET NOT NULL;

-- Crear función para generar slug automáticamente en INSERT
CREATE OR REPLACE FUNCTION generate_qr_slug()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.qr_slug IS NULL THEN
    NEW.qr_slug := CONCAT(
      LOWER(REPLACE(CAST(NEW.club_id AS TEXT), '-', '')),
      '-',
      CAST(NEW.numero AS TEXT),
      '-',
      EXTRACT(EPOCH FROM NOW())::BIGINT % 100000
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para generar slug en INSERT
DROP TRIGGER IF EXISTS set_qr_slug ON canchas;
CREATE TRIGGER set_qr_slug
  BEFORE INSERT ON canchas
  FOR EACH ROW
  EXECUTE FUNCTION generate_qr_slug();

-- 2. Tabla qr_scans
CREATE TABLE IF NOT EXISTS qr_scans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cancha_id   UUID NOT NULL REFERENCES canchas(id) ON DELETE CASCADE,
  club_id     UUID NOT NULL REFERENCES canchas(club_id) DEFERRABLE,
  scanned_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_agent  TEXT,
  converted   BOOLEAN NOT NULL DEFAULT FALSE
);

-- Índices para analytics queries
CREATE INDEX IF NOT EXISTS idx_qr_scans_cancha_id ON qr_scans(cancha_id);
CREATE INDEX IF NOT EXISTS idx_qr_scans_club_id   ON qr_scans(club_id);
CREATE INDEX IF NOT EXISTS idx_qr_scans_scanned_at ON qr_scans(scanned_at DESC);

-- 3. View qr_analytics_summary
CREATE OR REPLACE VIEW qr_analytics_summary AS
SELECT
  c.id                                                          AS cancha_id,
  c.club_id,
  c.nombre                                                      AS cancha_nombre,
  c.qr_slug,
  COUNT(qs.id)                                                  AS total_scans,
  COUNT(qs.id) FILTER (WHERE qs.converted = TRUE)               AS total_converted,
  ROUND(
    100.0 * COUNT(qs.id) FILTER (WHERE qs.converted = TRUE)
    / NULLIF(COUNT(qs.id), 0), 1
  )                                                             AS conversion_rate,
  COUNT(qs.id) FILTER (WHERE qs.scanned_at >= NOW() - INTERVAL '7 days')  AS scans_7d,
  COUNT(qs.id) FILTER (WHERE qs.scanned_at >= NOW() - INTERVAL '30 days') AS scans_30d,
  MAX(qs.scanned_at)                                            AS last_scan_at
FROM canchas c
LEFT JOIN qr_scans qs ON qs.cancha_id = c.id
GROUP BY c.id, c.club_id, c.nombre, c.qr_slug;
