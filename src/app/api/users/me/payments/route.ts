import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'
import type { PaymentsFilter } from '@/types/payments'

/**
 * GET /api/users/me/payments
 * Retorna el historial de pagos del usuario autenticado, paginado y filtrable.
 *
 * Query params:
 *   desde, hasta  — ISO date (YYYY-MM-DD)
 *   club_id       — UUID
 *   concepto      — reserva | membresia | torneo
 *   estado        — paid | pending | refunded | failed
 *   page          — default 1
 *   per_page      — default 20, max 100
 */
export async function GET(req: NextRequest) {
  const userId = req.headers.get('x-user-id')
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const filter: PaymentsFilter = {
    desde:    searchParams.get('desde') ?? undefined,
    hasta:    searchParams.get('hasta') ?? undefined,
    club_id:  searchParams.get('club_id') ?? undefined,
    concepto: searchParams.get('concepto') ?? undefined,
    estado:   (searchParams.get('estado') as PaymentsFilter['estado']) ?? undefined,
    page:     Number(searchParams.get('page') ?? 1),
    per_page: Math.min(Number(searchParams.get('per_page') ?? 20), 100),
  }

  const sb = createServiceClient()
  let query = sb
    .from('payment_history')
    .select(
      `*, refund_requests(id, estado, monto_reembolso_ars, procesado_at)`,
      { count: 'exact' },
    )
    .eq('usuario_id', userId)
    .order('created_at', { ascending: false })

  if (filter.desde)   query = query.gte('created_at', filter.desde)
  if (filter.hasta)   query = query.lte('created_at', `${filter.hasta}T23:59:59`)
  if (filter.club_id) query = query.eq('club_id', filter.club_id)
  if (filter.concepto) query = query.eq('concepto', filter.concepto)
  if (filter.estado)  query = query.eq('estado', filter.estado)

  const page = filter.page ?? 1
  const perPage = filter.per_page ?? 20
  query = query.range((page - 1) * perPage, page * perPage - 1)

  const { data, error, count } = await query

  if (error) {
    console.error('[payments] query error', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    data,
    meta: { total: count ?? 0, page, per_page: perPage },
  })
}
