export type DiscountType = 'percent' | 'fixed' | 'free';

export interface DiscountCode {
  id: string;
  club_id: string;
  codigo: string;
  tipo: DiscountType;
  valor: number;
  descripcion: string | null;
  min_reserva_ars: number;
  max_usos_total: number | null;
  max_usos_por_usuario: number;
  usos_actuales: number;
  cancha_id: string | null;
  horario_inicio: string | null; // "HH:MM:SS"
  horario_fin: string | null;
  dias_semana: number[] | null;  // 0=dom, 1=lun, ..., 6=sab
  activo: boolean;
  vence_at: string | null;       // ISO timestamp
  created_at: string;
}

export interface DiscountCodeUse {
  id: string;
  code_id: string;
  usuario_id: string;
  reserva_id: string;
  descuento_aplicado_ars: number;
  used_at: string;
}

// DTO para crear un código
export interface CreateDiscountCodeDto {
  codigo: string;
  tipo: DiscountType;
  valor: number;
  descripcion?: string;
  min_reserva_ars?: number;
  max_usos_total?: number | null;
  max_usos_por_usuario?: number;
  cancha_id?: string | null;
  horario_inicio?: string | null;
  horario_fin?: string | null;
  dias_semana?: number[] | null;
  vence_at?: string | null;
}

// DTO para editar un código
export interface UpdateDiscountCodeDto extends Partial<CreateDiscountCodeDto> {
  activo?: boolean;
}

// Request para validar un código en checkout
export interface ValidateCodeRequest {
  codigo: string;
  club_id: string;
  usuario_id: string;
  cancha_id: string;
  reserva_ars: number;       // precio base de la reserva
  hora_inicio: string;       // "HH:MM"
  hora_fin: string;
  dia_semana: number;        // 0-6
}

// Response de validación
export interface ValidateCodeResponse {
  valido: boolean;
  descuento_ars: number;
  precio_final_ars: number;
  mensaje?: string;          // mensaje de error si no es válido
  code?: DiscountCode;       // datos del código si es válido
}

// Código con stats de uso (para el dashboard del club)
export interface DiscountCodeWithStats extends DiscountCode {
  usos_restantes: number | null;
  total_descontado_ars: number;
}
