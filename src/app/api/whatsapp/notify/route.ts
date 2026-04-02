/**
 * POST /api/whatsapp/notify
 *
 * Webhook handler que recibe eventos de reservas (desde Supabase Database Webhook
 * o llamado directo) y envía la notificación WhatsApp correspondiente.
 *
 * Payload esperado:
 * {
 *   type: 'INSERT' | 'UPDATE',
 *   table: 'reservas',
 *   record: { ...reserva },
 *   old_record?: { ...reserva_anterior }
 * }
 *
 * Para probar localmente:
 *   curl -X POST http://localhost:3000/api/whatsapp/notify \
 *     -H "Content-Type: application/json" \
 *     -H "x-webhook-secret: <WEBHOOK_SECRET>" \
 *     -d '{"type":"INSERT","table":"reservas","record":{...}}'
 */

import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import {
  sendWhatsApp,
  msgConfirmacion,
  msgRecordatorio24h,
  msgCancelacion,
  formatFechaAR,
  formatHora,
  type ReservaInfo,
} from '@/lib/whatsapp'

// Supabase con service role para leer joins y escribir logs
function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

type NotificationType = 'confirmacion' | 'recordatorio_24h' | 'cancelacion'

export async function POST(req: NextRequest) {
  // Verificar secret del webhook para evitar llamadas no autorizadas
  const secret = req.headers.get('x-webhook-secret')
  if (secret !== process.env.WEBHOOK_SECRET && process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { type: string; table: string; record: Record<string, unknown>; old_record?: Record<string, unknown> }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { type, table, record, old_record } = body

  if (table !== 'reservas') {
    return NextResponse.json({ skipped: true, reason: 'Not a reservas event' })
  }

  const supabase = getSupabaseAdmin()

  // Determinar qué tipo de notificación enviar
  let notificationType: NotificationType | null = null

  if (type === 'INSERT') {
    notificationType = 'confirmacion'
  } else if (type === 'UPDATE') {
    const estadoAnterior = old_record?.estado as string | undefined
    const estadoNuevo = record.estado as string

    if (estadoAnterior !== 'cancelada' && estadoNuevo === 'cancelada') {
      notificationType = 'cancelacion'
    } else if (estadoAnterior !== 'confirmada' && estadoNuevo === 'confirmada') {
      // Re-confirmación de reserva (ej: pago completado)
      notificationType = 'confirmacion'
    }
  }

  if (!notificationType) {
    return NextResponse.json({ skipped: true, reason: 'No notification needed for this event' })
  }

  const reservaId = record.id as string
  const usuarioId = record.usuario_id as string

  // Obtener datos del usuario (phone), cancha y club
  const [{ data: usuario }, { data: cancha }] = await Promise.all([
    supabase.from('users').select('id, email, phone, whatsapp_opt_in').eq('id', usuarioId).single(),
    supabase.from('canchas').select('id, nombre, numero, club_id').eq('id', record.cancha_id as string).single(),
  ])

  // Si no hay phone → loguear como omitido y salir
  if (!usuario?.phone) {
    await logNotification(supabase, {
      reservaId,
      usuarioId,
      tipo: notificationType,
      estado: 'omitido',
      phone: 'sin-phone',
      mensaje: null,
      error: 'Usuario sin número de teléfono',
    })
    return NextResponse.json({ skipped: true, reason: 'User has no phone number' })
  }

  // Si el usuario optó por no recibir WhatsApp
  if (usuario.whatsapp_opt_in === false) {
    await logNotification(supabase, {
      reservaId,
      usuarioId,
      tipo: notificationType,
      estado: 'omitido',
      phone: usuario.phone,
      mensaje: null,
      error: 'Usuario con opt-out de WhatsApp',
    })
    return NextResponse.json({ skipped: true, reason: 'User opted out of WhatsApp' })
  }

  // Obtener nombre del club
  let clubNombre = 'el club'
  if (cancha?.club_id) {
    const { data: clubs } = await supabase
      .from('clubs')
      .select('nombre')
      .eq('id', cancha.club_id)
      .single()
    if (clubs?.nombre) clubNombre = clubs.nombre
  }

  // Armar info de la reserva
  const fecha = record.fecha as string
  const horaInicio = formatHora(record.hora_inicio as string)
  const horaFin = formatHora(record.hora_fin as string)

  const reservaInfo: ReservaInfo = {
    jugadorNombre: usuario.email?.split('@')[0] ?? 'jugador', // Fallback al email prefix
    clubNombre,
    canchaNombre: cancha?.nombre ?? `Cancha ${cancha?.numero ?? ''}`,
    fecha: formatFechaAR(fecha, record.hora_inicio as string),
    horaInicio,
    horaFin,
    precio: record.precio_total as number | undefined,
  }

  // Armar mensaje según tipo
  let mensaje: string
  if (notificationType === 'confirmacion') {
    mensaje = msgConfirmacion(reservaInfo)
  } else if (notificationType === 'cancelacion') {
    mensaje = msgCancelacion(reservaInfo)
  } else {
    mensaje = msgRecordatorio24h(reservaInfo)
  }

  // Enviar WhatsApp
  const result = await sendWhatsApp({ to: usuario.phone, body: mensaje })

  // Loguear resultado
  await logNotification(supabase, {
    reservaId,
    usuarioId,
    tipo: notificationType,
    estado: result.success ? 'enviado' : 'fallido',
    phone: usuario.phone,
    mensaje,
    error: result.error,
    proveedorMessageId: result.messageId,
  })

  if (!result.success) {
    console.error(`[WhatsApp] Error enviando ${notificationType} para reserva ${reservaId}:`, result.error)
    return NextResponse.json({ error: result.error }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    tipo: notificationType,
    reservaId,
    mocked: result.mocked,
  })
}

// ─── Helper para insertar en notification_logs ──────────────────────────────

async function logNotification(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: ReturnType<typeof createClient<any>>,
  params: {
    reservaId: string
    usuarioId: string
    tipo: NotificationType
    estado: 'enviado' | 'fallido' | 'omitido' | 'pendiente'
    phone: string
    mensaje: string | null
    error?: string
    proveedorMessageId?: string
  }
) {
  const { error } = await supabase.from('notification_logs').insert({
    reserva_id: params.reservaId,
    usuario_id: params.usuarioId,
    tipo: params.tipo,
    estado: params.estado,
    phone: params.phone,
    mensaje: params.mensaje,
    error_mensaje: params.error ?? null,
    proveedor: 'kapso',
    proveedor_message_id: params.proveedorMessageId ?? null,
    sent_at: params.estado === 'enviado' ? new Date().toISOString() : null,
  })
  if (error) {
    console.error('[WhatsApp] Error guardando notification_log:', error.message)
  }
}
