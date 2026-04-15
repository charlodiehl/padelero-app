export type NivelClase = 'principiante' | 'intermedio' | 'avanzado' | 'todos';
export type CategoriaClase = 'tecnica' | 'tactica' | 'fisica' | 'open';
export type EstadoSchedule = 'programada' | 'en_curso' | 'finalizada' | 'cancelada';
export type EstadoEnrollment = 'inscripto' | 'lista_espera' | 'cancelado';

export interface Instructor {
  id: string;
  user_id: string | null;
  club_id: string;
  bio: string;
  especialidad: string;
  años_experiencia: number;
  certificaciones: string[];
  foto_url: string | null;
  rating_promedio: number;
  total_clases: number;
  nombre?: string; // joined from users
}

export interface ClassType {
  id: string;
  club_id: string;
  instructor_id: string;
  nombre: string;
  descripcion: string;
  nivel: NivelClase;
  duracion_min: number;
  capacidad_max: number;
  precio_ars: number;
  categoria: CategoriaClase;
  activa: boolean;
  created_at: string;
  instructor?: Instructor;
}

export interface ClassSchedule {
  id: string;
  class_type_id: string;
  cancha_id: string | null;
  fecha_inicio: string;
  fecha_fin: string;
  recurrencia: string | null; // RRULE string
  estado: EstadoSchedule;
  motivo_cancelacion: string | null;
  class_type?: ClassType;
  inscriptos_count?: number;
}

export interface ClassEnrollment {
  id: string;
  schedule_id: string;
  jugador_id: string;
  estado: EstadoEnrollment;
  mp_payment_id: string | null;
  enrolled_at: string;
}

export interface ClassReview {
  id: string;
  enrollment_id: string;
  jugador_id: string;
  instructor_id: string;
  rating: number;
  comentario: string | null;
  created_at: string;
}

// Enriched type for the class listing UI
export interface ClaseCard {
  id: string; // schedule_id
  nombre: string;
  descripcion: string;
  nivel: NivelClase;
  categoria: CategoriaClase;
  fecha_inicio: string;
  fecha_fin: string;
  duracion_min: number;
  precio_ars: number;
  capacidad_max: number;
  inscriptos_count: number;
  instructor: {
    id: string;
    nombre: string;
    foto_url: string | null;
    rating_promedio: number;
    especialidad: string;
  };
  club_nombre: string;
  club_id: string;
  estado: EstadoSchedule;
}

export interface ClaseFilterState {
  nivel: NivelClase | null;
  categoria: CategoriaClase | null;
  club_id: string | null;
  instructor_id: string | null;
  fecha_desde: string | null;
  precio_max: number | null;
  searchQuery: string;
}
