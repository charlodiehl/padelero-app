import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import type { PaymentsSummary } from '@/types/payments'

/**
 * GET /api/users/me/payments/summary
 * Totales de pagos del jugador: mes actual, año actual, histórico.
 */
export async function GET(req: NextRequest) {
  const userId = req.headers.get('x-user-id')
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const sb = createServiceClient()
  const now = new Date()
  const mesInicio = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const anioInicio = new Date(now.getFullYear(), 0, 1).toISOString()

  const [mesPagos, anioPagos, todosPagos] = await Promise.all([
    sb
      .from('payment_history')
      .select('monto_ars, concepto')
      .eq('usuario_id', userId)
      .eq('estado', 'paid')
      .gte('created_at', mesInicio),
    sb
      .from('payment_history')
      .select('monto_ars')
      .eq('usuario_id', userId)
      .eq('estado', 'paid')
      .gte('created_at', anioInicio),
    sb
      .from('payment_history')
      .select('monto_ars')
      .eq('usuario_id', userId)
      .eq('estado', 'paid'),
  ])

  const sum = (rows: { monto_ars: number }[] | null) =>
    (rows ?? []).reduce((acc, r) => acc + Number(r.monto_ars), 0)

  const reservasMes = (mesPagos.data ?? []).filter(r => r.concepto === 'reserva').length

  const summary: PaymentsSummary = {
    total_mes_ars:        sum(mesPagos.data),
    total_anio_ars:       sum(anioPagos.data),
    total_todo_ars:       sum(todosPagos.data),
    cantidad_reservas_mes: reservasMes,
  }

  return NextResponse.json(summary)
}
