export type PartyEstado = 'open' | 'full' | 'cancelled' | 'played'
export type JoinEstado = 'pending' | 'accepted' | 'rejected'

export interface PartyPost {
  id: string
  creador_id: string
  club_id: string | null
  ciudad: string
  zona: string | null
  fecha: string  // YYYY-MM-DD
  hora_inicio: string  // HH:MM
  hora_fin: string     // HH:MM
  nivel_elo_min: number | null
  nivel_elo_max: number | null
  jugadores_necesarios: 1 | 2 | 3
  jugadores_actuales: string[]
  estado: PartyEstado
  reserva_id: string | null
  aprobacion_manual: boolean
  mensaje: string | null
  created_at: string
  expira_at: string
}

export interface PartyJoin {
  id: string
  post_id: string
  jugador_id: string
  estado: JoinEstado
  joined_at: string
}

export interface JugadorInfo {
  jugador_id: string
  nombre: string | null
  avatar: string | null
  joined_at: string
}

export interface PartyPostWithPlayers extends PartyPost {
  creador_nombre: string | null
  creador_avatar: string | null
  jugadores_aceptados_count: number
  jugadores_unidos: JugadorInfo[] | null
}

export interface CreatePartyPostPayload {
  ciudad: string
  zona?: string
  club_id?: string
  fecha: string
  hora_inicio: string
  hora_fin: string
  nivel_elo_min?: number
  nivel_elo_max?: number
  jugadores_necesarios: 1 | 2 | 3
  reserva_id?: string
  aprobacion_manual: boolean
  mensaje?: string
}
