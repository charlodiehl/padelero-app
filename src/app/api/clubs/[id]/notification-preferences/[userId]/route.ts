/**
 * PAD-197 — Preferencias de notificación de un jugador para un club
 *
 * DELETE /api/clubs/:id/notification-preferences/:userId
 *   → desuscribe al jugador de comunicados del club
 *   → el jugador puede hacerlo desde su perfil (self-service)
 *   → admin/owner también puede desuscribir a un jugador
 *
 * PUT /api/clubs/:id/notification-preferences/:userId
 *   → re-suscribir (body: { recibe_comunicados: boolean })
 */

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { getAuthUserId, requireClubRole } from '@/lib/club-auth'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; userId: string } }
) {
  const currentUserId = await getAuthUserId(request)
  if (!currentUserId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  // Self-service O admin/owner
  const isSelf = currentUserId === params.userId
  if (!isSelf) {
    const member = await requireClubRole(request, params.id, ['owner', 'admin'])
    if (!member) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    }
  }

  const supabase = getSupabaseAdmin()

  const { error } = await supabase
    .from('club_notification_preferences')
    .upsert(
      { usuario_id: params.userId, club_id: params.id, recibe_comunicados: false },
      { onConflict: 'usuario_id,club_id' }
    )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, recibe_comunicados: false })
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string; userId: string } }
) {
  const currentUserId = await getAuthUserId(request)
  if (!currentUserId) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const isSelf = currentUserId === params.userId
  if (!isSelf) {
    const member = await requireClubRole(request, params.id, ['owner', 'admin'])
    if (!member) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
    }
  }

  let body: { recibe_comunicados: boolean }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  const { error } = await supabase
    .from('club_notification_preferences')
    .upsert(
      {
        usuario_id: params.userId,
        club_id: params.id,
        recibe_comunicados: body.recibe_comunicados ?? true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'usuario_id,club_id' }
    )

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, recibe_comunicados: body.recibe_comunicados })
}
