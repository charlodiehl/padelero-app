/**
 * GET /api/cron/whatsapp-reminders
 *
 * Cron job que envía recordatorios WhatsApp 24hs antes de cada reserva.
 * Se ejecuta diariamente a las 10:00 AM Argentina (13:00 UTC).
 *
 * Configurar en vercel.json:
 * {
 *   "crons": [{ "path": "/api/cron/whatsapp-reminders", "schedule": "0 13 * * *" }]
 * }
 *
 * Para invocar manualmente:
 *   curl -H "Authorization: Bearer <CRON_SECRET>" \
 *     http://localhost:3000/api/cron/whatsapp-reminders
 */

import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import {
  sendWhatsApp,
  msgRecordatorio24h,
  formatFechaAR,
  formatHora,
  type ReservaInfo,
} from '@/lib/whatsapp'

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function GET(req: NextRequest) {
  // Verificar Authorization del cron (Vercel o invocación manual)
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = getSupabaseAdmin()

  // Calcular ventana de tiempo: reservas con fecha = mañana
  const hoy = new Date()
  const manana = new Date(hoy)
  manana.setDate(hoy.getDate() + 1)
  const fechaManana = manana.toISOString().split('T')[0]

  // Buscar reservas confirmadas para mañana que NO tengan ya un recordatorio enviado
  const { data: reservas, error: fetchError } = await supabase
    .from('reservas')
    .select(`
      id,
      usuario_id,
      cancha_id,
      fecha,
      hora_inicio,
      hora_fin,
      precio_total,
      estado
    `)
    .eq('fecha', fechaManana)
    .eq('estado', 'confirmada')

  if (fetchError) {
    console.error('[Cron Reminders] Error fetching reservas:', fetchError.message)
    return NextResponse.json({ error: fetchError.message }, { status: 500 })
  }

  if (!reservas || reservas.length === 0) {
    return NextResponse.json({ ok: true, enviados: 0, message: 'No hay reservas para mañana' })
  }

  // Filtrar las que ya tienen recordatorio enviado (evitar duplicados)
  const reservaIds = reservas.map((r) => r.id)
  const { data: yaEnviados } = await supabase
    .from('notification_logs')
    .select('reserva_id')
    .in('reserva_id', reservaIds)
    .eq('tipo', 'recordatorio_24h')
    .eq('estado', 'enviado')

  const yaEnviadosSet = new Set((yaEnviados ?? []).map((n) => n.reserva_id))
  const pendientes = reservas.filter((r) => !yaEnviadosSet.has(r.id))

  if (pendientes.length === 0) {
    return NextResponse.json({ ok: true, enviados: 0, message: 'Todos los recordatorios ya fueron enviados' })
  }

  // Procesar cada reserva pendiente
  let enviados = 0
  let errores = 0
  const resultados: Array<{ reservaId: string; estado: string }> = []

  for (const reserva of pendientes) {
    // Obtener usuario y cancha
    const [{ data: usuario }, { data: cancha }] = await Promise.all([
      supabase.from('users').select('id, email, phone, whatsapp_opt_in').eq('id', reserva.usuario_id).single(),
      supabase.from('canchas').select('id, nombre, numero, club_id').eq('id', reserva.cancha_id).single(),
    ])

    if (!usuario?.phone || usuario.whatsapp_opt_in === false) {
      await supabase.from('notification_logs').insert({
        reserva_id: reserva.id,
        usuario_id: reserva.usuario_id,
        tipo: 'recordatorio_24h',
        estado: 'omitido',
        phone: usuario?.phone ?? 'sin-phone',
        error_mensaje: !usuario?.phone ? 'Sin número' : 'Opt-out WhatsApp',
      })
      resultados.push({ reservaId: reserva.id, estado: 'omitido' })
      continue
    }

    // Obtener nombre del club
    let clubNombre = 'el club'
    if (cancha?.club_id) {
      const { data: club } = await supabase
        .from('clubs')
        .select('nombre')
        .eq('id', cancha.club_id)
        .single()
      if (club?.nombre) clubNombre = club.nombre
    }

    const reservaInfo: ReservaInfo = {
      jugadorNombre: usuario.email?.split('@')[0] ?? 'jugador',
      clubNombre,
      canchaNombre: cancha?.nombre ?? `Cancha ${cancha?.numero ?? ''}`,
      fecha: formatFechaAR(reserva.fecha, reserva.hora_inicio),
      horaInicio: formatHora(reserva.hora_inicio),
      horaFin: formatHora(reserva.hora_fin),
      precio: reserva.precio_total,
    }

    const mensaje = msgRecordatorio24h(reservaInfo)
    const result = await sendWhatsApp({ to: usuario.phone, body: mensaje })

    await supabase.from('notification_logs').insert({
      reserva_id: reserva.id,
      usuario_id: reserva.usuario_id,
      tipo: 'recordatorio_24h',
      estado: result.success ? 'enviado' : 'fallido',
      phone: usuario.phone,
      mensaje,
      error_mensaje: result.error ?? null,
      proveedor: 'kapso',
      proveedor_message_id: result.messageId ?? null,
      sent_at: result.success ? new Date().toISOString() : null,
    })

    if (result.success) {
      enviados++
      resultados.push({ reservaId: reserva.id, estado: 'enviado' })
    } else {
      errores++
      resultados.push({ reservaId: reserva.id, estado: 'fallido' })
      console.error(`[Cron Reminders] Error enviando a ${reserva.id}:`, result.error)
    }
  }

  return NextResponse.json({
    ok: true,
    fechaManana,
    total: pendientes.length,
    enviados,
    errores,
    omitidos: pendientes.length - enviados - errores,
  })
}
