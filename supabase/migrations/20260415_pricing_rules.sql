-- ============================================================
-- PAD-233: Precios Dinámicos por Hora Pico y Demanda
-- ============================================================

-- Tabla de reglas de precios
CREATE TABLE IF NOT EXISTS pricing_rules (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cancha_id             UUID REFERENCES canchas(id) ON DELETE CASCADE,
  club_id               UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  nombre                TEXT NOT NULL,
  tipo                  TEXT NOT NULL CHECK (tipo IN ('peak','valley','weekend','holiday','advance','surge')),
  precio_ars            NUMERIC(10,2) NOT NULL CHECK (precio_ars >= 0),
  dias_semana           INTEGER[],          -- 0=Dom, 1=Lun, ..., 6=Sáb
  hora_inicio           TIME,
  hora_fin              TIME,
  anticipacion_dias_min INTEGER,
  anticipacion_dias_max INTEGER,
  ocupacion_threshold   INTEGER CHECK (ocupacion_threshold BETWEEN 0 AND 100),
  activa                BOOLEAN NOT NULL DEFAULT true,
  prioridad             INTEGER NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pricing_rules_club_id ON pricing_rules(club_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_cancha_id ON pricing_rules(cancha_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_activa ON pricing_rules(activa);

-- Feriados nacionales argentinos 2026
CREATE TABLE IF NOT EXISTS argentina_feriados_2026 (
  id     SERIAL PRIMARY KEY,
  fecha  DATE NOT NULL UNIQUE,
  nombre TEXT NOT NULL
);

INSERT INTO argentina_feriados_2026 (fecha, nombre) VALUES
  ('2026-01-01', 'Año Nuevo'),
  ('2026-02-16', 'Carnaval'),
  ('2026-02-17', 'Carnaval'),
  ('2026-03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'),
  ('2026-04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'),
  ('2026-04-03', 'Viernes Santo'),
  ('2026-05-01', 'Día del Trabajador'),
  ('2026-05-25', 'Día de la Revolución de Mayo'),
  ('2026-06-20', 'Paso a la Inmortalidad del General Manuel Belgrano'),
  ('2026-07-09', 'Día de la Independencia'),
  ('2026-08-17', 'Paso a la Inmortalidad del General José de San Martín'),
  ('2026-10-12', 'Día del Respeto a la Diversidad Cultural'),
  ('2026-11-20', 'Día de la Soberanía Nacional'),
  ('2026-12-08', 'Inmaculada Concepción de María'),
  ('2026-12-25', 'Navidad')
ON CONFLICT (fecha) DO NOTHING;

-- ============================================================
-- Función: calculate_slot_price
-- Devuelve el precio final para un slot dado, aplicando todas
-- las reglas activas ordenadas por prioridad (mayor gana).
-- ============================================================
CREATE OR REPLACE FUNCTION calculate_slot_price(
  p_cancha_id   UUID,
  p_fecha       DATE,
  p_hora_inicio TIME,
  p_hora_fin    TIME
)
RETURNS NUMERIC AS $$
DECLARE
  v_precio        NUMERIC;
  v_dia_semana    INTEGER;
  v_es_feriado    BOOLEAN;
  v_anticipacion  INTEGER;
  v_ocupacion     NUMERIC;
  v_precio_base   NUMERIC;
  v_club_id       UUID;
  r               RECORD;
BEGIN
  -- Precio base de la cancha
  SELECT precio_hora, club_id INTO v_precio_base, v_club_id
  FROM canchas WHERE id = p_cancha_id;

  IF v_precio_base IS NULL THEN
    RETURN 0;
  END IF;

  v_precio := v_precio_base;

  -- Datos del slot
  v_dia_semana := EXTRACT(DOW FROM p_fecha)::INTEGER;  -- 0=Dom...6=Sáb
  v_es_feriado := EXISTS (SELECT 1 FROM argentina_feriados_2026 WHERE fecha = p_fecha);
  v_anticipacion := (p_fecha - CURRENT_DATE)::INTEGER;

  -- Ocupación actual de la cancha esta semana (% de slots ocupados)
  SELECT COALESCE(
    (COUNT(*) FILTER (WHERE status = 'confirmada')::NUMERIC /
     NULLIF(COUNT(*)::NUMERIC, 0)) * 100,
    0
  ) INTO v_ocupacion
  FROM reservas
  WHERE cancha_id = p_cancha_id
    AND fecha >= DATE_TRUNC('week', p_fecha)
    AND fecha <  DATE_TRUNC('week', p_fecha) + INTERVAL '7 days';

  -- Aplicar reglas por prioridad (mayor prioridad gana)
  FOR r IN
    SELECT *
    FROM pricing_rules
    WHERE activa = true
      AND (cancha_id = p_cancha_id OR (cancha_id IS NULL AND club_id = v_club_id))
    ORDER BY prioridad DESC
  LOOP
    CASE r.tipo
      WHEN 'holiday' THEN
        IF v_es_feriado THEN
          v_precio := r.precio_ars;
          EXIT;
        END IF;

      WHEN 'weekend' THEN
        IF v_dia_semana IN (0, 6) OR v_es_feriado THEN
          IF r.hora_inicio IS NULL OR (p_hora_inicio >= r.hora_inicio AND p_hora_fin <= r.hora_fin) THEN
            v_precio := r.precio_ars;
            EXIT;
          END IF;
        END IF;

      WHEN 'peak' THEN
        IF r.dias_semana IS NULL OR v_dia_semana = ANY(r.dias_semana) THEN
          IF r.hora_inicio IS NOT NULL
             AND p_hora_inicio >= r.hora_inicio
             AND p_hora_inicio < r.hora_fin THEN
            v_precio := r.precio_ars;
            EXIT;
          END IF;
        END IF;

      WHEN 'valley' THEN
        IF r.dias_semana IS NULL OR v_dia_semana = ANY(r.dias_semana) THEN
          IF r.hora_inicio IS NOT NULL
             AND p_hora_inicio >= r.hora_inicio
             AND p_hora_inicio < r.hora_fin THEN
            v_precio := r.precio_ars;
            EXIT;
          END IF;
        END IF;

      WHEN 'advance' THEN
        IF (r.anticipacion_dias_min IS NULL OR v_anticipacion >= r.anticipacion_dias_min)
           AND (r.anticipacion_dias_max IS NULL OR v_anticipacion <= r.anticipacion_dias_max) THEN
          v_precio := r.precio_ars;
          EXIT;
        END IF;

      WHEN 'surge' THEN
        IF r.ocupacion_threshold IS NOT NULL AND v_ocupacion >= r.ocupacion_threshold THEN
          v_precio := v_precio * (1 + r.precio_ars / 100.0);  -- precio_ars = % adicional
          EXIT;
        END IF;

      ELSE
        NULL;
    END CASE;
  END LOOP;

  RETURN ROUND(v_precio, 2);
END;
$$ LANGUAGE plpgsql STABLE;

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS pricing_rules_updated_at ON pricing_rules;
CREATE TRIGGER pricing_rules_updated_at
  BEFORE UPDATE ON pricing_rules
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
