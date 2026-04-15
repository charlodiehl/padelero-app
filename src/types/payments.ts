export type PaymentEstado = 'paid' | 'pending' | 'refunded' | 'failed'
export type RefundEstado = 'pending' | 'approved' | 'rejected'

export interface PaymentHistory {
  id: string
  usuario_id: string
  club_id: string | null
  reserva_id: string | null
  membresia_id: string | null
  torneo_id: string | null
  mp_payment_id: string | null
  monto_ars: number
  monto_descuento_ars: number
  concepto: string
  estado: PaymentEstado
  metodo_pago: string | null
  comprobante_pdf_url: string | null
  created_at: string
  // Joined fields
  club?: { nombre: string; logo_url?: string }
  reserva?: { fecha: string; hora_inicio: string; hora_fin: string; cancha?: { nombre: string } }
  refund_requests?: RefundRequest[]
}

export interface RefundRequest {
  id: string
  payment_id: string
  usuario_id: string
  motivo: string
  estado: RefundEstado
  mp_refund_id: string | null
  monto_reembolso_ars: number | null
  procesado_at: string | null
  nota_club: string | null
  created_at: string
  updated_at: string
  // Joined
  payment?: PaymentHistory
  usuario?: { email: string; nombre?: string }
}

export interface PaymentsSummary {
  total_mes_ars: number
  total_anio_ars: number
  total_todo_ars: number
  cantidad_reservas_mes: number
}

export interface PaymentsFilter {
  desde?: string        // ISO date
  hasta?: string
  club_id?: string
  concepto?: string
  estado?: PaymentEstado
  page?: number
  per_page?: number
}
