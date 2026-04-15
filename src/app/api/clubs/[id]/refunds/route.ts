import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

/**
 * GET /api/clubs/:id/refunds
 * Lista las solicitudes de reembolso del club. Solo accesible por el dueño/admin del club.
 *
 * Query params:
 *   estado — pending | approved | rejected (default: pending)
 *   page, per_page
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const userId = req.headers.get('x-user-id')
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  // TODO: verificar que userId es admin del club params.id cuando F20 (gestión de clubes) esté implementado
  // Por ahora se confía en el header (proteger esta ruta con middleware de club admin)

  const { searchParams } = new URL(req.url)
  const estado = searchParams.get('estado') ?? 'pending'
  const page = Number(searchParams.get('page') ?? 1)
  const perPage = Math.min(Number(searchParams.get('per_page') ?? 20), 100)

  const sb = createServiceClient()

  const { data, error, count } = await sb
    .from('refund_requests')
    .select(
      `*,
       payment_history!inner(
         id, monto_ars, monto_descuento_ars, concepto, created_at, mp_payment_id,
         reservas(fecha, hora_inicio, hora_fin, canchas(nombre))
       ),
       users!inner(email)`,
      { count: 'exact' },
    )
    .eq('payment_history.club_id', params.id)
    .eq('estado', estado)
    .order('created_at', { ascending: false })
    .range((page - 1) * perPage, page * perPage - 1)

  if (error) {
    console.error('[club-refunds] query error', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    data,
    meta: { total: count ?? 0, page, per_page: perPage },
  })
}
