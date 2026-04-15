/**
 * PAD-194 — Remover un miembro del club
 *
 * DELETE /api/clubs/:id/members/:userId
 *   Soft-delete: cambia estado a 'removed'.
 *   Owner puede remover a cualquier miembro (excepto sí mismo si es el único owner).
 *   Admin puede remover a staff/coach/viewer.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireClubRole } from '@/lib/club-auth'

type Params = { params: { id: string; userId: string } }

export async function DELETE(request: NextRequest, { params }: Params) {
  const { id: clubId, userId: targetUserId } = params

  const actor = await requireClubRole(request, clubId, ['owner', 'admin'])
  if (!actor) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  if (actor.user_id === targetUserId) {
    return NextResponse.json({ error: 'No podés removerte a vos mismo' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()

  // Obtener el miembro objetivo
  const { data: targetMember, error: fetchError } = await supabase
    .from('club_members')
    .select('id, rol, estado')
    .eq('club_id', clubId)
    .eq('user_id', targetUserId)
    .eq('estado', 'active')
    .single()

  if (fetchError || !targetMember) {
    return NextResponse.json({ error: 'Miembro no encontrado' }, { status: 404 })
  }

  // Admin no puede remover a owners ni otros admins
  if (actor.rol === 'admin' && (targetMember.rol === 'owner' || targetMember.rol === 'admin')) {
    return NextResponse.json({ error: 'No tenés permisos para remover este miembro' }, { status: 403 })
  }

  const { error: updateError } = await supabase
    .from('club_members')
    .update({ estado: 'removed' })
    .eq('club_id', clubId)
    .eq('user_id', targetUserId)

  if (updateError) {
    return NextResponse.json({ error: 'Error removiendo miembro' }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
