export interface ClubReview {
  id: string
  club_id: string
  jugador_id: string
  reserva_id: string
  rating: number
  titulo: string | null
  cuerpo: string
  aspectos: {
    instalaciones?: number
    atencion?: number
    precio?: number
    estacionamiento?: number
  }
  respuesta_club: string | null
  respuesta_at: string | null
  estado: 'published' | 'flagged' | 'removed'
  created_at: string
  updated_at: string
  users?: { email: string }
}

export interface ReviewsSummary {
  club_id: string
  club_nombre: string
  rating_promedio: number
  total_reviews: number
  estrellas_5: number
  estrellas_4: number
  estrellas_3: number
  estrellas_2: number
  estrellas_1: number
  avg_instalaciones: number | null
  avg_atencion: number | null
  avg_precio: number | null
  avg_estacionamiento: number | null
}

export interface ReviewFormData {
  reserva_id: string
  rating: number
  titulo?: string
  cuerpo: string
  aspectos?: {
    instalaciones?: number
    atencion?: number
    precio?: number
    estacionamiento?: number
  }
}
