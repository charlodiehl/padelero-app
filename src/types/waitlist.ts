export type WaitlistEstado = 'waiting' | 'notified' | 'expired' | 'confirmed' | 'cancelled';

export interface WaitlistEntry {
  id: string;
  reserva_slot_id: string;
  usuario_id: string;
  club_id: string;
  fecha_turno: string; // DATE as string
  hora_inicio: string; // TIME as string
  posicion: number;
  estado: WaitlistEstado;
  telefono?: string;
  notificado_at?: string;
  expira_at?: string;
  created_at: string;
  updated_at: string;
}

export interface JoinWaitlistRequest {
  reserva_slot_id: string;
  usuario_id: string;
  club_id: string;
  fecha_turno: string;
  hora_inicio: string;
  telefono?: string;
}

export interface ConfirmWaitlistRequest {
  entryId: string;
}

export interface WaitlistSlotInfo {
  reserva_slot_id: string;
  total_en_espera: number;
  entries: Pick<WaitlistEntry, 'id' | 'posicion' | 'estado' | 'usuario_id'>[];
}
