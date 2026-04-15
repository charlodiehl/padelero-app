export type Modalidad = 'amistoso' | 'competitivo';
export type EstadoPartido = 'abierto' | 'completo' | 'cancelado';
export type EstadoJugador = 'pendiente' | 'confirmado' | 'rechazado';

export interface OpenMatchPlayer {
  id: string;
  open_match_id: string;
  jugador_id: string;
  nombre: string;
  foto_url?: string;
  elo: number;
  estado: EstadoJugador;
  mp_payment_id?: string;
  paid_at?: string;
  joined_at: string;
}

export interface OpenMatch {
  id: string;
  reserva_id: string;
  organizador_id: string;
  organizador_nombre: string;
  organizador_foto?: string;
  organizador_elo: number;
  club_id: string;
  club_nombre: string;
  club_direccion: string;
  club_ciudad: string;
  cancha_nombre: string;
  fecha: string; // ISO date string
  hora_inicio: string; // HH:MM
  hora_fin: string; // HH:MM
  nivel_elo_min: number;
  nivel_elo_max: number;
  modalidad: Modalidad;
  precio_por_jugador_ars: number;
  lugares_totales: number;
  jugadores_confirmados: number;
  jugadores: OpenMatchPlayer[];
  estado: EstadoPartido;
  moderacion_activa: boolean;
  lat?: number;
  lng?: number;
  created_at: string;
}

export interface OpenMatchFilters {
  fecha?: string;
  ciudad?: string;
  modalidad?: Modalidad | null;
  eloMin?: number | null;
  eloMax?: number | null;
  precioMax?: number | null;
  soloDisponibles: boolean;
}
