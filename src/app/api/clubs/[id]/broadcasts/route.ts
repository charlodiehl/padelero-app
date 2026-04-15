/**
 * PAD-197 — Comunicados Masivos del Club
 *
 * GET  /api/clubs/:id/broadcasts  → historial de comunicados con stats
 * POST /api/clubs/:id/broadcasts  → crear y enviar comunicado
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireClubRole } from '@/lib/club-auth'
import { sendWhatsApp, normalizePhone } from '@/lib/whatsapp'
import { sendPushToUser } from '@/lib/push'

const BATCH_SIZE = 50
const MAX_PER_DAY = 2

// ─── GET /api/clubs/:id/broadcasts ─────────────────────────────────────────

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const member = await requireClubRole(request, params.id, ['owner', 'admin'])
  if (!member) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('club_broadcasts')
    .select('id, titulo, mensaje, segmento, canal, estado, total_destinatarios, total_entregados, enviado_at, created_at')
    .eq('club_id', params.id)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ broadcasts: data ?? [] })
}

// ─── POST /api/clubs/:id/broadcasts ────────────────────────────────────────

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const member = await requireClubRole(request, params.id, ['owner', 'admin'])
  if (!member) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  let body: {
    titulo: string
    mensaje: string
    segmento: 'all' | 'members' | 'active_last_30d'
    canal: 'whatsapp' | 'push' | 'ambos'
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  const { titulo, mensaje, segmento = 'all', canal = 'push' } = body

  if (!titulo || titulo.length > 50) {
    return NextResponse.json({ error: 'Título requerido (máx 50 caracteres)' }, { status: 400 })
  }
  if (!mensaje || mensaje.length > 300) {
    return NextResponse.json({ error: 'Mensaje requerido (máx 300 caracteres)' }, { status: 400 })
  }
  if (!['all', 'members', 'active_last_30d'].includes(segmento)) {
    return NextResponse.json({ error: 'Segmento inválido' }, { status: 400 })
  }
  if (!['whatsapp', 'push', 'ambos'].includes(canal)) {
    return NextResponse.json({ error: 'Canal inválido' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  // Verificar límite diario (máx 2 comunicados por club por día)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)

  const { count: hoyCount } = await supabase
    .from('club_broadcasts')
    .select('id', { count: 'exact', head: true })
    .eq('club_id', params.id)
    .eq('estado', 'sent')
    .gte('enviado_at', hoy.toISOString())

  if ((hoyCount ?? 0) >= MAX_PER_DAY) {
    return NextResponse.json(
      { error: `Límite diario alcanzado (${MAX_PER_DAY} comunicados por día)` },
      { status: 429 }
    )
  }

  // Obtener destinatarios según segmento
  const destinatarios = await getDestinatarios(supabase, params.id, segmento)

  // Crear registro del broadcast
  const { data: broadcast, error: insertError } = await supabase
    .from('club_broadcasts')
    .insert({
      club_id: params.id,
      autor_id: member.user_id,
      titulo,
      mensaje,
      segmento,
      canal,
      estado: 'sent',
      total_destinatarios: destinatarios.length,
      total_entregados: 0,
      enviado_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  if (insertError || !broadcast) {
    return NextResponse.json({ error: insertError?.message ?? 'Error al crear broadcast' }, { status: 500 })
  }

  const broadcastId = broadcast.id

  // Enviar en batches de 50
  let entregados = 0
  for (let i = 0; i < destinatarios.length; i += BATCH_SIZE) {
    const batch = destinatarios.slice(i, i + BATCH_SIZE)
    const results = await sendBatch(supabase, broadcastId, batch, titulo, mensaje, canal)
    entregados += results.entregados

    // Pequeña pausa entre batches para no saturar
    if (i + BATCH_SIZE < destinatarios.length) {
      await new Promise(r => setTimeout(r, 200))
    }
  }

  // Actualizar contador de entregados
  await supabase
    .from('club_broadcasts')
    .update({ total_entregados: entregados })
    .eq('id', broadcastId)

  return NextResponse.json({
    ok: true,
    broadcastId,
    total_destinatarios: destinatarios.length,
    total_entregados: entregados,
  })
}

// ─── Helpers ───────────────────────────────────────────────────────────────

type Destinatario = { usuario_id: string; phone: string | null }

async function getDestinatarios(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  clubId: string,
  segmento: string
): Promise<Destinatario[]> {
  // Obtener usuarios que NO se desuscribieron de este club
  const { data: unsubs } = await supabase
    .from('club_notification_preferences')
    .select('usuario_id')
    .eq('club_id', clubId)
    .eq('recibe_comunicados', false)

  const unsubIds = new Set((unsubs ?? []).map((u: { usuario_id: string }) => u.usuario_id))

  let query

  if (segmento === 'members') {
    // Solo miembros activos del club
    query = supabase
      .from('club_members')
      .select('user_id, users(phone)')
      .eq('club_id', clubId)
      .eq('estado', 'active')
  } else if (segmento === 'active_last_30d') {
    // Jugadores con reservas en los últimos 30 días
    const hace30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    query = supabase
      .from('reservas')
      .select('usuario_id, users(phone)')
      .eq('canchas.club_id', clubId)
      .gte('created_at', hace30)
      .eq('estado', 'confirmada')
  } else {
    // Todos los jugadores que alguna vez reservaron en el club
    query = supabase
      .from('reservas')
      .select('usuario_id, users(phone)')
      .eq('canchas.club_id', clubId)
      .eq('estado', 'confirmada')
  }

  const { data } = await query ?? { data: [] }

  // Deduplicar y filtrar desuscriptos
  const seen = new Set<string>()
  const result: Destinatario[] = []

  for (const row of data ?? []) {
    const uid = (row as { usuario_id?: string; user_id?: string }).usuario_id
              ?? (row as { usuario_id?: string; user_id?: string }).user_id
    if (!uid || seen.has(uid) || unsubIds.has(uid)) continue
    seen.add(uid)
    const rawPhone = (row as { users?: { phone?: string } }).users?.phone ?? null
    result.push({ usuario_id: uid, phone: rawPhone })
  }

  return result
}

async function sendBatch(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  broadcastId: string,
  destinatarios: Destinatario[],
  titulo: string,
  mensaje: string,
  canal: string
): Promise<{ entregados: number }> {
  const canales: ('whatsapp' | 'push')[] =
    canal === 'ambos' ? ['whatsapp', 'push'] :
    canal === 'whatsapp' ? ['whatsapp'] : ['push']

  let entregados = 0

  for (const dest of destinatarios) {
    for (const ch of canales) {
      let estado: 'sent' | 'failed' | 'unsubscribed' = 'failed'

      if (ch === 'whatsapp') {
        if (!dest.phone) {
          estado = 'unsubscribed'
        } else {
          const result = await sendWhatsApp({
            to: normalizePhone(dest.phone),
            body: `📢 *${titulo}*\n\n${mensaje}`,
          })
          estado = result.success ? 'sent' : 'failed'
        }
      } else {
        const result = await sendPushToUser(dest.usuario_id, {
          title: titulo,
          body: mensaje,
          tipo: 'comunicado',
        })
        estado = result.success ? 'sent' : 'failed'
      }

      if (estado === 'sent') entregados++

      await supabase.from('broadcast_recipients').insert({
        broadcast_id: broadcastId,
        usuario_id: dest.usuario_id,
        canal: ch,
        estado,
        sent_at: estado === 'sent' ? new Date().toISOString() : null,
      })
    }
  }

  return { entregados }
}
