-- Migration: Clases y Entrenamientos (PAD-244)
-- Creates tables for class types, schedules, enrollments, instructors and reviews

-- Enum types
CREATE TYPE nivel_clase AS ENUM ('principiante', 'intermedio', 'avanzado', 'todos');
CREATE TYPE categoria_clase AS ENUM ('tecnica', 'tactica', 'fisica', 'open');
CREATE TYPE estado_schedule AS ENUM ('programada', 'en_curso', 'finalizada', 'cancelada');
CREATE TYPE estado_enrollment AS ENUM ('inscripto', 'lista_espera', 'cancelado');

-- Instructors
CREATE TABLE instructors (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  club_id UUID NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  especialidad TEXT NOT NULL DEFAULT '',
  años_experiencia INT NOT NULL DEFAULT 0,
  certificaciones TEXT[] NOT NULL DEFAULT '{}',
  foto_url TEXT,
  rating_promedio NUMERIC(3,2) NOT NULL DEFAULT 0,
  total_clases INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Class types (templates for recurring classes)
CREATE TABLE class_types (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  club_id UUID NOT NULL,
  instructor_id UUID NOT NULL REFERENCES instructors(id) ON DELETE RESTRICT,
  nombre TEXT NOT NULL,
  descripcion TEXT NOT NULL DEFAULT '',
  nivel nivel_clase NOT NULL DEFAULT 'todos',
  duracion_min INT NOT NULL DEFAULT 60,
  capacidad_max INT NOT NULL DEFAULT 8,
  precio_ars NUMERIC(10,2) NOT NULL DEFAULT 0,
  categoria categoria_clase NOT NULL DEFAULT 'open',
  activa BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Class schedules (actual instances of classes)
CREATE TABLE class_schedules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  class_type_id UUID NOT NULL REFERENCES class_types(id) ON DELETE CASCADE,
  cancha_id UUID,
  fecha_inicio TIMESTAMPTZ NOT NULL,
  fecha_fin TIMESTAMPTZ NOT NULL,
  recurrencia TEXT, -- RRULE string for recurring classes
  estado estado_schedule NOT NULL DEFAULT 'programada',
  motivo_cancelacion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Class enrollments
CREATE TABLE class_enrollments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  schedule_id UUID NOT NULL REFERENCES class_schedules(id) ON DELETE CASCADE,
  jugador_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  estado estado_enrollment NOT NULL DEFAULT 'inscripto',
  mp_payment_id TEXT,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(schedule_id, jugador_id)
);

-- Class reviews (post-class ratings for instructors)
CREATE TABLE class_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  enrollment_id UUID NOT NULL REFERENCES class_enrollments(id) ON DELETE CASCADE,
  jugador_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  instructor_id UUID NOT NULL REFERENCES instructors(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comentario TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(enrollment_id) -- one review per enrollment
);

-- Indexes for common queries
CREATE INDEX idx_class_schedules_fecha ON class_schedules(fecha_inicio);
CREATE INDEX idx_class_schedules_estado ON class_schedules(estado);
CREATE INDEX idx_class_schedules_type ON class_schedules(class_type_id);
CREATE INDEX idx_class_enrollments_schedule ON class_enrollments(schedule_id);
CREATE INDEX idx_class_enrollments_jugador ON class_enrollments(jugador_id);
CREATE INDEX idx_class_types_club ON class_types(club_id);
CREATE INDEX idx_class_types_instructor ON class_types(instructor_id);
CREATE INDEX idx_instructors_club ON instructors(club_id);

-- View: enriched class schedules for listing
CREATE VIEW class_schedule_details AS
SELECT
  cs.id,
  cs.fecha_inicio,
  cs.fecha_fin,
  cs.estado,
  cs.cancha_id,
  ct.id AS class_type_id,
  ct.nombre,
  ct.descripcion,
  ct.nivel,
  ct.categoria,
  ct.duracion_min,
  ct.capacidad_max,
  ct.precio_ars,
  ct.club_id,
  i.id AS instructor_id,
  i.foto_url AS instructor_foto_url,
  i.rating_promedio AS instructor_rating,
  i.especialidad AS instructor_especialidad,
  COUNT(ce.id) FILTER (WHERE ce.estado = 'inscripto') AS inscriptos_count
FROM class_schedules cs
JOIN class_types ct ON ct.id = cs.class_type_id
JOIN instructors i ON i.id = ct.instructor_id
LEFT JOIN class_enrollments ce ON ce.schedule_id = cs.id
WHERE cs.estado = 'programada'
  AND cs.fecha_inicio > NOW()
GROUP BY cs.id, ct.id, i.id;

-- RLS Policies
ALTER TABLE instructors ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_reviews ENABLE ROW LEVEL SECURITY;

-- Public read for instructors, class_types, class_schedules
CREATE POLICY "instructors_public_read" ON instructors FOR SELECT USING (true);
CREATE POLICY "class_types_public_read" ON class_types FOR SELECT USING (activa = true);
CREATE POLICY "class_schedules_public_read" ON class_schedules FOR SELECT USING (true);

-- Enrollments: jugadores only see their own
CREATE POLICY "enrollments_own_read" ON class_enrollments
  FOR SELECT USING (jugador_id = auth.uid());

CREATE POLICY "enrollments_own_insert" ON class_enrollments
  FOR INSERT WITH CHECK (jugador_id = auth.uid());

CREATE POLICY "enrollments_own_update" ON class_enrollments
  FOR UPDATE USING (jugador_id = auth.uid());

-- Reviews: jugadores only see/write their own
CREATE POLICY "reviews_own_read" ON class_reviews
  FOR SELECT USING (jugador_id = auth.uid());

CREATE POLICY "reviews_own_insert" ON class_reviews
  FOR INSERT WITH CHECK (jugador_id = auth.uid());

-- Function: update instructor rating after new review
CREATE OR REPLACE FUNCTION update_instructor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE instructors
  SET
    rating_promedio = (
      SELECT ROUND(AVG(rating)::numeric, 2)
      FROM class_reviews
      WHERE instructor_id = NEW.instructor_id
    ),
    total_clases = (
      SELECT COUNT(DISTINCT cs.id)
      FROM class_enrollments ce
      JOIN class_schedules cs ON cs.id = ce.schedule_id
      JOIN class_types ct ON ct.id = cs.class_type_id
      WHERE ct.instructor_id = NEW.instructor_id
        AND cs.estado = 'finalizada'
    )
  WHERE id = NEW.instructor_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER after_class_review_insert
  AFTER INSERT ON class_reviews
  FOR EACH ROW EXECUTE FUNCTION update_instructor_rating();
