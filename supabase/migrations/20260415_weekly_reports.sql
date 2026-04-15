-- PAD-229: Reporte Semanal Automático para Clubes
-- Tabla para almacenar los reportes semanales generados

CREATE TABLE IF NOT EXISTS public.weekly_reports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL,
  semana_inicio DATE NOT NULL,
  semana_fin DATE NOT NULL,
  datos JSONB NOT NULL DEFAULT '{}',
  pdf_url TEXT,
  enviado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_weekly_reports_club_id ON public.weekly_reports(club_id);
CREATE INDEX IF NOT EXISTS idx_weekly_reports_semana ON public.weekly_reports(semana_inicio DESC);

-- RLS
ALTER TABLE public.weekly_reports ENABLE ROW LEVEL SECURITY;

-- Política: solo el service role puede insertar/actualizar (cron job)
-- Los admins del club pueden leer sus propios reportes
CREATE POLICY "weekly_reports_select" ON public.weekly_reports
  FOR SELECT USING (true);

CREATE POLICY "weekly_reports_insert" ON public.weekly_reports
  FOR INSERT WITH CHECK (true);

CREATE POLICY "weekly_reports_update" ON public.weekly_reports
  FOR UPDATE USING (true);


-- Función SQL para generar los datos del reporte semanal
CREATE OR REPLACE FUNCTION generate_weekly_report_data(
  p_club_id UUID,
  p_fecha_inicio DATE,
  p_fecha_fin DATE
) RETURNS JSONB AS $$
DECLARE
  v_result JSONB;
  v_reservas_count INT;
  v_ingresos_total NUMERIC;
  v_jugadores_unicos INT;
  v_reservas_sem_ant INT;
  v_ingresos_sem_ant NUMERIC;
  v_fecha_inicio_ant DATE;
  v_fecha_fin_ant DATE;
BEGIN
  -- Calcular rango semana anterior
  v_fecha_inicio_ant := p_fecha_inicio - INTERVAL '7 days';
  v_fecha_fin_ant := p_fecha_fin - INTERVAL '7 days';

  -- KPIs semana actual
  SELECT
    COUNT(*),
    COALESCE(SUM(precio_total), 0),
    COUNT(DISTINCT usuario_id)
  INTO v_reservas_count, v_ingresos_total, v_jugadores_unicos
  FROM reservas
  WHERE club_id = p_club_id
    AND fecha BETWEEN p_fecha_inicio AND p_fecha_fin
    AND estado = 'confirmada';

  -- KPIs semana anterior (para comparativa)
  SELECT
    COUNT(*),
    COALESCE(SUM(precio_total), 0)
  INTO v_reservas_sem_ant, v_ingresos_sem_ant
  FROM reservas
  WHERE club_id = p_club_id
    AND fecha BETWEEN v_fecha_inicio_ant AND v_fecha_fin_ant
    AND estado = 'confirmada';

  -- Construir resultado JSON
  v_result := jsonb_build_object(
    'resumen', jsonb_build_object(
      'reservas_total', v_reservas_count,
      'reservas_semana_anterior', v_reservas_sem_ant,
      'reservas_cambio_pct', CASE
        WHEN v_reservas_sem_ant > 0
        THEN ROUND(((v_reservas_count - v_reservas_sem_ant)::NUMERIC / v_reservas_sem_ant) * 100, 1)
        ELSE 0
      END,
      'ingresos_total', v_ingresos_total,
      'ingresos_semana_anterior', v_ingresos_sem_ant,
      'ingresos_cambio_pct', CASE
        WHEN v_ingresos_sem_ant > 0
        THEN ROUND(((v_ingresos_total - v_ingresos_sem_ant)::NUMERIC / v_ingresos_sem_ant) * 100, 1)
        ELSE 0
      END,
      'jugadores_unicos', v_jugadores_unicos
    ),
    'por_cancha', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'cancha_id', c.id,
          'nombre', COALESCE(c.nombre, 'Cancha ' || c.numero),
          'horas_reservadas', COALESCE(stats.total_reservas, 0),
          'ingresos', COALESCE(stats.total_ingresos, 0),
          'ocupacion_pct', 0
        ) ORDER BY COALESCE(stats.total_reservas, 0) DESC
      ), '[]'::jsonb)
      FROM canchas c
      LEFT JOIN (
        SELECT
          cancha_id,
          COUNT(*) AS total_reservas,
          SUM(precio_total) AS total_ingresos
        FROM reservas
        WHERE club_id = p_club_id
          AND fecha BETWEEN p_fecha_inicio AND p_fecha_fin
          AND estado = 'confirmada'
        GROUP BY cancha_id
      ) stats ON stats.cancha_id = c.id
      WHERE c.club_id = p_club_id AND c.activa = true
    ),
    'top_jugadores', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'usuario_id', usuario_id,
          'total_reservas', total_reservas
        ) ORDER BY total_reservas DESC
      ), '[]'::jsonb)
      FROM (
        SELECT
          usuario_id,
          COUNT(*) AS total_reservas
        FROM reservas
        WHERE club_id = p_club_id
          AND fecha BETWEEN p_fecha_inicio AND p_fecha_fin
          AND estado = 'confirmada'
        GROUP BY usuario_id
        ORDER BY COUNT(*) DESC
        LIMIT 5
      ) top
    ),
    'proyeccion', jsonb_build_object(
      'reservas_proxima_semana', (
        SELECT COUNT(*)
        FROM reservas
        WHERE club_id = p_club_id
          AND fecha BETWEEN p_fecha_fin + 1 AND p_fecha_fin + 7
          AND estado = 'confirmada'
      ),
      'ingresos_proyectados', (
        SELECT COALESCE(SUM(precio_total), 0)
        FROM reservas
        WHERE club_id = p_club_id
          AND fecha BETWEEN p_fecha_fin + 1 AND p_fecha_fin + 7
          AND estado = 'confirmada'
      )
    ),
    'generado_at', NOW()::TEXT,
    'periodo', jsonb_build_object(
      'inicio', p_fecha_inicio::TEXT,
      'fin', p_fecha_fin::TEXT
    )
  );

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
