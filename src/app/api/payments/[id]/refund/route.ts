import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

/**
 * POST /api/payments/:id/refund
 * Solicita un reembolso. Valida que el turno sea >24h en el futuro.
 * Body: { motivo: string }
 *
 * GET /api/payments/:id/refund
 * Devuelve el estado del reembolso asociado al pago.
 */

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const userId = req.headers.get('x-user-id')
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const body = await req.json()
  const motivo: string = (body.motivo ?? '').trim()
  if (!motivo) {
    return NextResponse.json({ error: 'El motivo es obligatorio' }, { status: 400 })
  }

  const sb = createServiceClient()

  // Verificar que el pago pertenece al usuario y está en estado 'paid'
  const { data: pago, error: pagoErr } = await sb
    .from('payment_history')
    .select('*, reservas(fecha, hora_inicio)')
    .eq('id', params.id)
    .eq('usuario_id', userId)
    .single()

  if (pagoErr || !pago) {
    return NextResponse.json({ error: 'Pago no encontrado' }, { status: 404 })
  }
  if (pago.estado !== 'paid') {
    return NextResponse.json(
      { error: 'Solo se pueden reembolsar pagos en estado "paid"' },
      { status: 422 },
    )
  }

  // Validar elegibilidad: el turno debe ser al menos 24h en el futuro
  const reserva = pago.reservas as any
  if (reserva?.fecha && reserva?.hora_inicio) {
    const turnoDate = new Date(`${reserva.fecha}T${reserva.hora_inicio}`)
    const horasRestantes = (turnoDate.getTime() - Date.now()) / 3_600_000
    if (horasRestantes < 24) {
      return NextResponse.json(
        { error: 'Solo se puede solicitar reembolso hasta 24h antes del turno' },
        { status: 422 },
      )
    }
  }

  // Verificar que no haya ya una solicitud pendiente
  const { data: existing } = await sb
    .from('refund_requests')
    .select('id, estado')
    .eq('payment_id', params.id)
    .in('estado', ['pending', 'approved'])
    .maybeSingle()

  if (existing) {
    return NextResponse.json(
      { error: 'Ya existe una solicitud de reembolso activa para este pago' },
      { status: 409 },
    )
  }

  const { data: refund, error: refundErr } = await sb
    .from('refund_requests')
    .insert({
      payment_id: params.id,
      usuario_id: userId,
      motivo,
      monto_reembolso_ars: pago.monto_ars - pago.monto_descuento_ars,
    })
    .select()
    .single()

  if (refundErr) {
    console.error('[refund] insert error', refundErr)
    return NextResponse.json({ error: refundErr.message }, { status: 500 })
  }

  return NextResponse.json(refund, { status: 201 })
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const userId = req.headers.get('x-user-id')
  if (!userId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const sb = createServiceClient()
  const { data, error } = await sb
    .from('refund_requests')
    .select('*')
    .eq('payment_id', params.id)
    .eq('usuario_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  if (!data) {
    return NextResponse.json({ error: 'No hay reembolso para este pago' }, { status: 404 })
  }

  return NextResponse.json(data)
}
