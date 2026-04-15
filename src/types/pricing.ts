export type PricingRuleTipo =
  | 'peak'
  | 'valley'
  | 'weekend'
  | 'holiday'
  | 'advance'
  | 'surge'
  | 'base';

export interface PricingRule {
  id: string;
  cancha_id: string;
  club_id: string;
  nombre: string;
  tipo: PricingRuleTipo;
  precio_ars: number;
  dias_semana: number[] | null;   // 0=dom, 1=lun, ..., 6=sáb
  hora_inicio: string | null;     // "HH:MM:SS"
  hora_fin: string | null;
  anticipacion_dias_min: number | null;
  anticipacion_dias_max: number | null;
  ocupacion_threshold: number | null;
  porcentaje_ajuste: number | null;
  activa: boolean;
  prioridad: number;
  created_at: string;
}

export interface PricePreviewResponse {
  precio: number;
  precio_base: number;
  badge: string | null;
  tooltip: string | null;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
}

export interface HeatmapSlot {
  cancha_id: string;
  cancha_nombre: string;
  fecha: string;
  dia_semana: string;
  hora: string;
  precio: number;
  precio_base: number;
  tipo: 'peak' | 'valley' | 'normal';
}

export const TIPO_LABELS: Record<PricingRuleTipo, string> = {
  peak:     'Hora pico',
  valley:   'Precio valle',
  weekend:  'Fin de semana',
  holiday:  'Feriado',
  advance:  'Reserva anticipada',
  surge:    'Alta demanda',
  base:     'Precio base',
};

export const TIPO_COLORS: Record<PricingRuleTipo, string> = {
  peak:     'bg-red-100 text-red-700',
  valley:   'bg-blue-100 text-blue-700',
  weekend:  'bg-purple-100 text-purple-700',
  holiday:  'bg-yellow-100 text-yellow-700',
  advance:  'bg-green-100 text-green-700',
  surge:    'bg-orange-100 text-orange-700',
  base:     'bg-gray-100 text-gray-700',
};

export const DIAS_LABELS: Record<number, string> = {
  0: 'Dom',
  1: 'Lun',
  2: 'Mar',
  3: 'Mié',
  4: 'Jue',
  5: 'Vie',
  6: 'Sáb',
};
