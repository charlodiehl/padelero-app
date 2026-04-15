/**
 * PAD-197 — Detalle de un comunicado
 *
 * GET /api/clubs/:id/broadcasts/:broadcastId  → detalles + lista de destinatarios
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireClubRole } from '@/lib/club-auth'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; broadcastId: string } }
) {
  const member = await requireClubRole(request, params.id, ['owner', 'admin'])
  if (!member) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()

  // Verificar que el broadcast pertenece al club
  const { data: broadcast, error: broadcastError } = await supabase
    .from('club_broadcasts')
    .select('*')
    .eq('id', params.broadcastId)
    .eq('club_id', params.id)
    .single()

  if (broadcastError || !broadcast) {
    return NextResponse.json({ error: 'Comunicado no encontrado' }, { status: 404 })
  }

  // Obtener lista de destinatarios (primeros 200 para el dashboard)
  const { data: recipients } = await supabase
    .from('broadcast_recipients')
    .select('usuario_id, canal, estado, sent_at')
    .eq('broadcast_id', params.broadcastId)
    .order('created_at', { ascending: true })
    .limit(200)

  // Conteos por estado
  const sent = recipients?.filter(r => r.estado === 'sent').length ?? 0
  const failed = recipients?.filter(r => r.estado === 'failed').length ?? 0
  const unsubscribed = recipients?.filter(r => r.estado === 'unsubscribed').length ?? 0

  return NextResponse.json({
    broadcast,
    recipients: recipients ?? [],
    stats: { sent, failed, unsubscribed },
  })
}
