export type PricingRuleType =
  | 'peak'      // Hora pico
  | 'valley'    // Hora valle
  | 'weekend'   // Fin de semana
  | 'holiday'   // Feriado
  | 'advance'   // Anticipación
  | 'surge';    // Surge por ocupación

export interface PricingRule {
  id: string;
  cancha_id: string | null;
  club_id: string;
  nombre: string;
  tipo: PricingRuleType;
  precio_ars: number;
  dias_semana: number[] | null;         // 0=domingo ... 6=sábado
  hora_inicio: string | null;           // HH:MM
  hora_fin: string | null;              // HH:MM
  anticipacion_dias_min: number | null;
  anticipacion_dias_max: number | null;
  ocupacion_threshold: number | null;   // 0-100
  activa: boolean;
  prioridad: number;
  created_at: string;
  updated_at: string;
}

export interface CreatePricingRuleInput {
  cancha_id?: string | null;
  club_id: string;
  nombre: string;
  tipo: PricingRuleType;
  precio_ars: number;
  dias_semana?: number[] | null;
  hora_inicio?: string | null;
  hora_fin?: string | null;
  anticipacion_dias_min?: number | null;
  anticipacion_dias_max?: number | null;
  ocupacion_threshold?: number | null;
  activa?: boolean;
  prioridad?: number;
}

export interface PricePreviewResult {
  cancha_id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  precio_base: number;
  precio_final: number;
  reglas_aplicadas: AppliedRule[];
}

export interface AppliedRule {
  nombre: string;
  tipo: PricingRuleType;
  precio_ars: number;
  prioridad: number;
}

export interface PricingHeatmapSlot {
  dia: string;          // YYYY-MM-DD
  hora: string;         // HH:MM
  precio: number;
  nivel: 'bajo' | 'medio' | 'alto';  // verde / amarillo / rojo
}

export interface PricingHeatmapResponse {
  club_id: string;
  semana_inicio: string;
  slots: PricingHeatmapSlot[];
}
