-- ============================================================
-- PAD-219: Precios Dinámicos por Hora Pico y Demanda
-- Migración: tablas pricing_rules, argentina_feriados_2026
-- y función calculate_slot_price()
-- ============================================================

-- ----------------------------------------------------------
-- Tabla: pricing_rules
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS pricing_rules (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cancha_id               UUID NOT NULL REFERENCES canchas(id) ON DELETE CASCADE,
  club_id                 UUID NOT NULL,
  nombre                  TEXT NOT NULL,
  tipo                    TEXT NOT NULL CHECK (tipo IN ('peak','valley','weekend','holiday','advance','surge','base')),
  precio_ars              NUMERIC(10,2) NOT NULL,
  -- Días de semana: 0=domingo, 1=lunes, ..., 6=sábado (array de ints, NULL = todos los días)
  dias_semana             INT[],
  hora_inicio             TIME,
  hora_fin                TIME,
  -- Para reglas de tipo 'advance'
  anticipacion_dias_min   INT,
  anticipacion_dias_max   INT,
  -- Para surge pricing: % de ocupación que activa la regla (ej: 80 = 80%)
  ocupacion_threshold     INT,
  -- Porcentaje de recargo/descuento para surge/advance (ej: 10 = +10%)
  porcentaje_ajuste       NUMERIC(5,2),
  activa                  BOOLEAN NOT NULL DEFAULT true,
  -- Mayor número = mayor prioridad (si dos reglas aplican, gana la de mayor prioridad)
  prioridad               INT NOT NULL DEFAULT 0,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pricing_rules_cancha_id ON pricing_rules(cancha_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_club_id   ON pricing_rules(club_id);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_activa    ON pricing_rules(activa);

-- RLS
ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;

-- Clubs ven y gestionan sus propias reglas (usando service role en el backend)
CREATE POLICY "service_role_all" ON pricing_rules
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ----------------------------------------------------------
-- Tabla: argentina_feriados_2026
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS argentina_feriados_2026 (
  fecha       DATE PRIMARY KEY,
  descripcion TEXT NOT NULL
);

-- Feriados nacionales Argentina 2026
INSERT INTO argentina_feriados_2026 (fecha, descripcion) VALUES
  ('2026-01-01', 'Año Nuevo'),
  ('2026-03-02', 'Lunes de Carnaval'),
  ('2026-03-03', 'Martes de Carnaval'),
  ('2026-03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'),
  ('2026-04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'),
  ('2026-04-03', 'Viernes Santo'),
  ('2026-05-01', 'Día del Trabajador'),
  ('2026-05-25', 'Día de la Revolución de Mayo'),
  ('2026-06-15', 'Paso a la Inmortalidad del General Don Martín Miguel de Güemes'),
  ('2026-06-20', 'Paso a la Inmortalidad del General Manuel Belgrano'),
  ('2026-07-09', 'Día de la Independencia'),
  ('2026-08-17', 'Paso a la Inmortalidad del General Don José de San Martín'),
  ('2026-10-12', 'Día del Respeto a la Diversidad Cultural'),
  ('2026-11-20', 'Día de la Soberanía Nacional'),
  ('2026-12-08', 'Inmaculada Concepción de María'),
  ('2026-12-25', 'Navidad')
ON CONFLICT (fecha) DO NOTHING;

-- ----------------------------------------------------------
-- Función: calculate_slot_price(cancha_id, fecha, hora_inicio, hora_fin)
-- Evalúa todas las reglas activas y devuelve el precio final
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION calculate_slot_price(
  p_cancha_id   UUID,
  p_fecha       DATE,
  p_hora_inicio TIME,
  p_hora_fin    TIME
)
RETURNS NUMERIC AS $$
DECLARE
  v_precio_base     NUMERIC(10,2);
  v_precio_final    NUMERIC(10,2);
  v_dia_semana      INT;  -- 0=domingo ... 6=sábado
  v_es_feriado      BOOLEAN;
  v_anticipacion    INT;
  v_ocupacion_pct   NUMERIC(5,2);
  v_rule            RECORD;
  v_matched_price   NUMERIC(10,2);
  v_matched_prio    INT := -1;
BEGIN
  -- Día de la semana del slot (0=domingo, 1=lunes..., 6=sábado)
  v_dia_semana := EXTRACT(DOW FROM p_fecha)::INT;

  -- ¿Es feriado?
  SELECT EXISTS (
    SELECT 1 FROM argentina_feriados_2026 WHERE fecha = p_fecha
  ) INTO v_es_feriado;

  -- Anticipación en días desde hoy
  v_anticipacion := (p_fecha - CURRENT_DATE)::INT;

  -- Precio base de la cancha (fallback)
  SELECT COALESCE(precio_custom, 0) INTO v_precio_base
  FROM canchas
  WHERE id = p_cancha_id;

  v_precio_final := v_precio_base;

  -- % de ocupación de la cancha en la semana del slot
  SELECT
    ROUND(
      COUNT(*) * 100.0 /
      NULLIF(
        -- Calcular slots disponibles en la semana (asumiendo turnos de 90min, 8h/día)
        7 * 5,
        0
      ),
      2
    )
  INTO v_ocupacion_pct
  FROM reservas
  WHERE cancha_id = p_cancha_id
    AND estado NOT IN ('cancelada')
    AND fecha >= DATE_TRUNC('week', p_fecha)::DATE
    AND fecha < (DATE_TRUNC('week', p_fecha) + INTERVAL '7 days')::DATE;

  v_ocupacion_pct := COALESCE(v_ocupacion_pct, 0);

  -- Evaluar reglas en orden de prioridad (mayor prioridad primero)
  FOR v_rule IN
    SELECT *
    FROM pricing_rules
    WHERE cancha_id = p_cancha_id
      AND activa = true
    ORDER BY prioridad DESC, created_at ASC
  LOOP
    -- Verificar que aplica al día/hora del slot
    DECLARE
      v_aplica BOOLEAN := true;
    BEGIN
      -- Verificar días de semana
      IF v_rule.dias_semana IS NOT NULL AND array_length(v_rule.dias_semana, 1) > 0 THEN
        IF NOT (v_dia_semana = ANY(v_rule.dias_semana)) THEN
          v_aplica := false;
        END IF;
      END IF;

      -- Verificar franja horaria
      IF v_aplica AND v_rule.hora_inicio IS NOT NULL AND v_rule.hora_fin IS NOT NULL THEN
        IF NOT (p_hora_inicio >= v_rule.hora_inicio AND p_hora_inicio < v_rule.hora_fin) THEN
          v_aplica := false;
        END IF;
      END IF;

      -- Regla tipo 'holiday': solo aplica si es feriado
      IF v_aplica AND v_rule.tipo = 'holiday' THEN
        IF NOT v_es_feriado THEN
          v_aplica := false;
        END IF;
      END IF;

      -- Regla tipo 'advance': verificar rango de anticipación
      IF v_aplica AND v_rule.tipo = 'advance' THEN
        IF v_rule.anticipacion_dias_min IS NOT NULL AND v_anticipacion < v_rule.anticipacion_dias_min THEN
          v_aplica := false;
        END IF;
        IF v_rule.anticipacion_dias_max IS NOT NULL AND v_anticipacion > v_rule.anticipacion_dias_max THEN
          v_aplica := false;
        END IF;
      END IF;

      -- Regla tipo 'surge': solo aplica si la ocupación supera el threshold
      IF v_aplica AND v_rule.tipo = 'surge' THEN
        IF v_rule.ocupacion_threshold IS NOT NULL AND v_ocupacion_pct < v_rule.ocupacion_threshold THEN
          v_aplica := false;
        END IF;
      END IF;

      -- Si aplica y tiene mayor prioridad que la actual ganadora
      IF v_aplica AND v_rule.prioridad > v_matched_prio THEN
        -- Reglas con precio_ars directo (peak, valley, weekend, holiday, base)
        IF v_rule.tipo IN ('peak', 'valley', 'weekend', 'holiday', 'base') THEN
          v_matched_price := v_rule.precio_ars;
          v_matched_prio  := v_rule.prioridad;
        -- Reglas con porcentaje (advance, surge)
        ELSIF v_rule.tipo IN ('advance', 'surge') AND v_rule.porcentaje_ajuste IS NOT NULL THEN
          v_matched_price := v_precio_final * (1 + v_rule.porcentaje_ajuste / 100.0);
          v_matched_prio  := v_rule.prioridad;
        END IF;
      END IF;
    END;
  END LOOP;

  -- Aplicar precio ganador o quedarse con el base
  IF v_matched_prio >= 0 THEN
    v_precio_final := v_matched_price;
  END IF;

  RETURN ROUND(v_precio_final, 2);
END;
$$ LANGUAGE plpgsql STABLE;

-- ----------------------------------------------------------
-- Función helper: get_price_label(tipo) — etiqueta para el frontend
-- ----------------------------------------------------------
CREATE OR REPLACE FUNCTION get_price_label(p_tipo TEXT)
RETURNS TEXT AS $$
BEGIN
  RETURN CASE p_tipo
    WHEN 'peak'     THEN 'Hora pico'
    WHEN 'valley'   THEN 'Precio especial'
    WHEN 'weekend'  THEN 'Fin de semana'
    WHEN 'holiday'  THEN 'Feriado'
    WHEN 'advance'  THEN 'Reserva anticipada'
    WHEN 'surge'    THEN 'Alta demanda'
    WHEN 'base'     THEN 'Precio base'
    ELSE 'Precio'
  END;
END;
$$ LANGUAGE plpgsql IMMUTABLE;
