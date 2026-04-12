import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Client for browser/public use (anon key)
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Admin client for server-side use (service role key)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export type Cancha = {
  id: string;
  club_id: string;
  numero: number;
  nombre: string;
  tipo: 'techada' | 'descubierta';
  superficie: string;
  precio_custom: number | null;
  activa: boolean;
  offset_minutos: number;
  duracion_turno_minutos: number | null;
};

export type Club = {
  id: string;
  nombre: string;
  slug: string;
  horario_apertura: string;
  horario_cierre: string;
  precio_base: number;
  duracion_turno_minutos: number;
  telefono?: string;
  direccion?: string;
  amenities?: string[];
};

export type Reserva = {
  id: string;
  club_id: string;
  cancha_id: string;
  usuario_id: string | null;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  precio_total: number;
  estado: 'pendiente' | 'confirmada' | 'cancelada';
  metodo_pago: string;
  tipo: string;
  motivo_bloqueo: string | null;
  created_at: string;
};

export type SlotDisponible = {
  hora_inicio: string;
  hora_fin: string;
  disponible: boolean;
};

export type MembershipPlan = {
  id: string;
  club_id: string;
  name: string;
  sessions: number;
  price_cents: number;
  duration_days: number;
  active: boolean;
  created_at: string;
};

export type MemberPass = {
  id: string;
  user_id: string;
  plan_id: string;
  club_id: string;
  sessions_remaining: number;
  expires_at: string;
  status: 'active' | 'expired' | 'depleted';
  purchased_at: string;
  created_at: string;
};
