-- PAD-174: Reseñas y Calificaciones de Clubes
-- Migración: 2026-04-14

-- ============================================================
-- 1. Tabla club_reviews
-- ============================================================
CREATE TABLE IF NOT EXISTS public.club_reviews (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id         UUID NOT NULL REFERENCES public.clubes(id) ON DELETE CASCADE,
  jugador_id      UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reserva_id      UUID NOT NULL REFERENCES public.reservas(id) ON DELETE RESTRICT,
  rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  titulo          TEXT,
  cuerpo          TEXT NOT NULL,
  aspectos        JSONB DEFAULT '{}',
  -- aspectos: { "instalaciones": 5, "atencion": 4, "precio": 3, "estacionamiento": 4 }
  respuesta_club  TEXT,
  respuesta_at    TIMESTAMPTZ,
  estado          TEXT NOT NULL DEFAULT 'published'
                      CHECK (estado IN ('published', 'flagged', 'removed')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un usuario solo puede tener una reseña por club
CREATE UNIQUE INDEX IF NOT EXISTS uq_club_reviews_jugador_club
  ON public.club_reviews (club_id, jugador_id);

-- Índices para consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_club_reviews_club_id   ON public.club_reviews (club_id);
CREATE INDEX IF NOT EXISTS idx_club_reviews_jugador_id ON public.club_reviews (jugador_id);
CREATE INDEX IF NOT EXISTS idx_club_reviews_estado     ON public.club_reviews (estado);

-- ============================================================
-- 2. Función + trigger: updated_at automático
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_club_reviews_updated_at
  BEFORE UPDATE ON public.club_reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- 3. Función + trigger: recalcular rating en clubes
-- ============================================================
CREATE OR REPLACE FUNCTION public.recalcular_rating_club()
RETURNS TRIGGER AS $$
DECLARE
  v_club_id UUID;
  v_promedio NUMERIC;
  v_count    INTEGER;
BEGIN
  -- Determinar qué club_id afecta esta operación
  IF TG_OP = 'DELETE' THEN
    v_club_id := OLD.club_id;
  ELSE
    v_club_id := NEW.club_id;
  END IF;

  -- Recalcular solo con reseñas publicadas
  SELECT
    ROUND(AVG(rating)::NUMERIC, 2),
    COUNT(*)
  INTO v_promedio, v_count
  FROM public.club_reviews
  WHERE club_id = v_club_id
    AND estado = 'published';

  UPDATE public.clubes
  SET
    rating_promedio = COALESCE(v_promedio, 0),
    total_reviews   = COALESCE(v_count, 0),
    updated_at      = now()
  WHERE id = v_club_id;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_recalcular_rating_club
  AFTER INSERT OR UPDATE OR DELETE ON public.club_reviews
  FOR EACH ROW EXECUTE FUNCTION public.recalcular_rating_club();

-- ============================================================
-- 4. View: club_rating_summary
-- ============================================================
CREATE OR REPLACE VIEW public.club_rating_summary AS
SELECT
  cr.club_id,
  c.nombre                                     AS club_nombre,
  ROUND(AVG(cr.rating)::NUMERIC, 2)           AS rating_promedio,
  COUNT(*)                                     AS total_reviews,
  COUNT(*) FILTER (WHERE cr.rating = 5)        AS estrellas_5,
  COUNT(*) FILTER (WHERE cr.rating = 4)        AS estrellas_4,
  COUNT(*) FILTER (WHERE cr.rating = 3)        AS estrellas_3,
  COUNT(*) FILTER (WHERE cr.rating = 2)        AS estrellas_2,
  COUNT(*) FILTER (WHERE cr.rating = 1)        AS estrellas_1,
  ROUND(AVG((cr.aspectos->>'instalaciones')::NUMERIC), 2) AS avg_instalaciones,
  ROUND(AVG((cr.aspectos->>'atencion')::NUMERIC), 2)      AS avg_atencion,
  ROUND(AVG((cr.aspectos->>'precio')::NUMERIC), 2)        AS avg_precio,
  ROUND(AVG((cr.aspectos->>'estacionamiento')::NUMERIC), 2) AS avg_estacionamiento
FROM public.club_reviews cr
JOIN public.clubes c ON c.id = cr.club_id
WHERE cr.estado = 'published'
GROUP BY cr.club_id, c.nombre;

-- ============================================================
-- 5. RLS Policies (Row Level Security)
-- ============================================================
ALTER TABLE public.club_reviews ENABLE ROW LEVEL SECURITY;

-- Lectura pública de reseñas publicadas
CREATE POLICY "reviews_select_published"
  ON public.club_reviews FOR SELECT
  USING (estado = 'published');

-- Un jugador puede ver sus propias reseñas (cualquier estado)
CREATE POLICY "reviews_select_own"
  ON public.club_reviews FOR SELECT
  USING (jugador_id = auth.uid());

-- Solo el jugador autenticado puede insertar su propia reseña
CREATE POLICY "reviews_insert_own"
  ON public.club_reviews FOR INSERT
  WITH CHECK (jugador_id = auth.uid());

-- Solo el jugador puede editar su propia reseña
CREATE POLICY "reviews_update_own"
  ON public.club_reviews FOR UPDATE
  USING (jugador_id = auth.uid())
  WITH CHECK (jugador_id = auth.uid());
