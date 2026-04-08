/**
 * GET /api/caja
 *
 * Devuelve reservas con estado de pago para el panel de caja.
 * Params: periodo (hoy|semana|mes), club_id
 *
 * PATCH /api/caja
 * Body: { id, payment_status }
 * Actualiza el payment_status de una reserva.
 *
 * Feature: PAD-43 — Panel de Caja para Clubes
 */

import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

function getDateRange(periodo: string): { desde: string; hasta: string } {
  const now = new Date()
  const hasta = new Date(now)
  hasta.setHours(23, 59, 59, 999)

  const desde = new Date(now)
  if (periodo === 'hoy') {
    desde.setHours(0, 0, 0, 0)
  } else if (periodo === 'semana') {
    desde.setDate(desde.getDate() - 7)
    desde.setHours(0, 0, 0, 0)
  } else {
    // mes
    desde.setDate(desde.getDate() - 30)
    desde.setHours(0, 0, 0, 0)
  }

  return { desde: desde.toISOString(), hasta: hasta.toISOString() }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const periodo = searchParams.get('periodo') ?? 'mes'
  const clubId = searchParams.get('club_id')

  const supabase = getSupabaseAdmin()
  const { desde, hasta } = getDateRange(periodo)

  let query = supabase
    .from('reservas')
    .select(`
      id,
      fecha,
      hora_inicio,
      hora_fin,
      precio_total,
      estado,
      payment_status,
      created_at,
      cancha:canchas(id, nombre, numero, club_id),
      usuario:users(id, email, phone)
    `)
    .gte('fecha', desde.substring(0, 10))
    .lte('fecha', hasta.substring(0, 10))
    .order('fecha', { ascending: false })
    .order('hora_inicio', { ascending: false })

  if (clubId) {
    // Filtramos por club_id via canchas
    const { data: canchas } = await supabase
      .from('canchas')
      .select('id')
      .eq('club_id', clubId)

    const canchaIds = (canchas ?? []).map((c: { id: string }) => c.id)
    if (canchaIds.length > 0) {
      query = query.in('cancha_id', canchaIds)
    }
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const reservas = data ?? []

  // Calcular resumen financiero
  const totalCobrado = reservas
    .filter((r) => r.payment_status === 'paid')
    .reduce((sum, r) => sum + (r.precio_total ?? 0), 0)

  const totalPendiente = reservas
    .filter((r) => r.payment_status === 'pending')
    .reduce((sum, r) => sum + (r.precio_total ?? 0), 0)

  return NextResponse.json({
    reservas,
    resumen: {
      totalCobrado,
      totalPendiente,
      cantidadReservas: reservas.length,
      periodo,
    },
  })
}

export async function PATCH(req: NextRequest) {
  let body: { id: string; payment_status: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  const { id, payment_status } = body

  if (!id || !['paid', 'pending', 'cancelled'].includes(payment_status)) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()
  const { error } = await supabase
    .from('reservas')
    .update({ payment_status })
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, id, payment_status })
}
