export interface OnboardingStep1 {
  name: string;
  address: string;
  city: string;
  province: string;
  phone: string;
  logo_url?: string;
  description: string;
}

export interface CourtConfig {
  name: string;
  court_type: 'indoor' | 'outdoor' | 'cubierta';
  surface: 'cristal' | 'moquette' | 'cemento';
}

export interface OnboardingStep2 {
  courts: CourtConfig[];
}

export interface DayHours {
  day_of_week: number; // 0=Dom, 1=Lun, ..., 6=Sáb
  is_open: boolean;
  open_time: string;  // HH:MM
  close_time: string; // HH:MM
}

export interface OnboardingStep3 {
  hours: DayHours[];
}

export interface OnboardingStep4 {
  price_per_hour: number;
  has_peak_pricing: boolean;
  peak_price_per_hour?: number;
  peak_start_time?: string;
  peak_end_time?: string;
  has_member_pricing: boolean;
  member_price_per_hour?: number;
}

export interface OnboardingStep5 {
  skip_payment: boolean;
  public_key?: string;
  access_token?: string;
}

export interface OnboardingData {
  club_id?: string;
  step1?: OnboardingStep1;
  step2?: OnboardingStep2;
  step3?: OnboardingStep3;
  step4?: OnboardingStep4;
  step5?: OnboardingStep5;
  current_step: number;
}

export const DAYS_OF_WEEK = [
  { day: 1, label: 'Lunes', short: 'Lun' },
  { day: 2, label: 'Martes', short: 'Mar' },
  { day: 3, label: 'Miércoles', short: 'Mié' },
  { day: 4, label: 'Jueves', short: 'Jue' },
  { day: 5, label: 'Viernes', short: 'Vie' },
  { day: 6, label: 'Sábado', short: 'Sáb' },
  { day: 0, label: 'Domingo', short: 'Dom' },
];

export const COURT_TYPES = [
  { value: 'indoor', label: 'Indoor' },
  { value: 'outdoor', label: 'Outdoor' },
  { value: 'cubierta', label: 'Cubierta' },
] as const;

export const COURT_SURFACES = [
  { value: 'cristal', label: 'Cristal' },
  { value: 'moquette', label: 'Moquette' },
  { value: 'cemento', label: 'Cemento' },
] as const;

export const ARGENTINA_PROVINCES = [
  'Buenos Aires',
  'CABA',
  'Catamarca',
  'Chaco',
  'Chubut',
  'Córdoba',
  'Corrientes',
  'Entre Ríos',
  'Formosa',
  'Jujuy',
  'La Pampa',
  'La Rioja',
  'Mendoza',
  'Misiones',
  'Neuquén',
  'Río Negro',
  'Salta',
  'San Juan',
  'San Luis',
  'Santa Cruz',
  'Santa Fe',
  'Santiago del Estero',
  'Tierra del Fuego',
  'Tucumán',
];
