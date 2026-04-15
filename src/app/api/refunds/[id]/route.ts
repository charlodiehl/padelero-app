import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

/**
 * PATCH /api/refunds/:id
 * El club aprueba o rechaza el reembolso.
 * Body: { estado: 'approved' | 'rejected', nota_club?: string }
 *
 * Al aprobar: marca estado='refunded' en payment_history y llama MP Refunds API.
 * TODO: integrar MP Refunds API cuando F11 esté implementado.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const userId = req.headers.get('x-user-id')
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const body = await req.json()
  const nuevoEstado: 'approved' | 'rejected' = body.estado
  const notaClub: string = (body.nota_club ?? '').trim()

  if (!['approved', 'rejected'].includes(nuevoEstado)) {
    return NextResponse.json(
      { error: 'Estado inválido. Usar "approved" o "rejected".' },
      { status: 400 },
    )
  }

  const sb = createServiceClient()

  const { data: refund, error: fetchErr } = await sb
    .from('refund_requests')
    .select('*, payment_history(id, club_id, monto_ars, monto_descuento_ars, mp_payment_id)')
    .eq('id', params.id)
    .single()

  if (fetchErr || !refund) {
    return NextResponse.json({ error: 'Solicitud no encontrada' }, { status: 404 })
  }
  if (refund.estado !== 'pending') {
    return NextResponse.json(
      { error: 'Esta solicitud ya fue procesada' },
      { status: 422 },
    )
  }

  // TODO: verificar que userId es admin del club refund.payment_history.club_id

  const updatePayload: Record<string, unknown> = {
    estado: nuevoEstado,
    procesado_at: new Date().toISOString(),
    nota_club: notaClub || null,
  }

  if (nuevoEstado === 'approved') {
    // TODO: llamar MP Refunds API con refund.payment_history.mp_payment_id
    // const mpRefundId = await mercadoPagoRefund(...)
    // updatePayload.mp_refund_id = mpRefundId
    updatePayload.monto_reembolso_ars =
      Number(refund.payment_history.monto_ars) -
      Number(refund.payment_history.monto_descuento_ars)
  }

  const { data: updated, error: updateErr } = await sb
    .from('refund_requests')
    .update(updatePayload)
    .eq('id', params.id)
    .select()
    .single()

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 })
  }

  // Si se aprobó, actualizar estado del pago a 'refunded'
  if (nuevoEstado === 'approved') {
    await sb
      .from('payment_history')
      .update({ estado: 'refunded' })
      .eq('id', refund.payment_id)
  }

  // TODO: enviar notificación WhatsApp + Push al jugador (F3/F23)

  return NextResponse.json(updated)
}
