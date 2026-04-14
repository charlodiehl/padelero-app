-- PAD-170: Mapa de Clubes y Descubrimiento de Canchas
-- Agrega campos de geolocalización y vista de disponibilidad a la tabla clubes

-- Agregar columnas de geolocalización (lat/lng ya existen, se agregan ciudad, barrio, radio_km)
ALTER TABLE clubes
  ADD COLUMN IF NOT EXISTS ciudad TEXT,
  ADD COLUMN IF NOT EXISTS barrio TEXT,
  ADD COLUMN IF NOT EXISTS radio_km NUMERIC(5,2) DEFAULT 10;

-- Índice para búsquedas geográficas
CREATE INDEX IF NOT EXISTS idx_clubes_lat_lng ON clubes (lat, lng) WHERE lat IS NOT NULL AND lng IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_clubes_ciudad ON clubes (ciudad) WHERE ciudad IS NOT NULL;

-- View: clubes_con_disponibilidad
-- Une clubes con canchas disponibles para el día actual
CREATE OR REPLACE VIEW clubes_con_disponibilidad AS
SELECT
  c.id,
  c.nombre,
  c.slug,
  c.direccion,
  c.ciudad,
  c.barrio,
  c.lat,
  c.lng,
  c.radio_km,
  c.telefono,
  c.email,
  c.logo_url,
  c.fotos,
  c.amenities,
  c.horario_apertura,
  c.horario_cierre,
  c.precio_base,
  c.rating_promedio,
  c.total_reviews,
  c.activo,
  c.plan,
  COUNT(DISTINCT ca.id) AS total_canchas,
  COUNT(DISTINCT ca.id) FILTER (
    WHERE ca.activa = true
    AND NOT EXISTS (
      SELECT 1 FROM reservas r
      WHERE r.cancha_id = ca.id
        AND r.fecha = CURRENT_DATE
        AND r.estado NOT IN ('cancelada', 'rechazada')
    )
  ) AS canchas_disponibles_hoy
FROM clubes c
LEFT JOIN canchas ca ON ca.club_id = c.id AND ca.activa = true
WHERE c.activo = true
GROUP BY c.id;
