/**
 * PAD-197 — Guardar borrador de comunicado
 *
 * POST /api/clubs/:id/broadcasts/draft  → guarda sin enviar
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireClubRole } from '@/lib/club-auth'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const member = await requireClubRole(request, params.id, ['owner', 'admin'])
  if (!member) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  let body: {
    titulo?: string
    mensaje?: string
    segmento?: string
    canal?: string
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  const { titulo = '', mensaje = '', segmento = 'all', canal = 'push' } = body

  if (titulo.length > 50) {
    return NextResponse.json({ error: 'Título máx 50 caracteres' }, { status: 400 })
  }
  if (mensaje.length > 300) {
    return NextResponse.json({ error: 'Mensaje máx 300 caracteres' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('club_broadcasts')
    .insert({
      club_id: params.id,
      autor_id: member.user_id,
      titulo,
      mensaje,
      segmento,
      canal,
      estado: 'draft',
    })
    .select('id')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Error al guardar borrador' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, broadcastId: data.id })
}
