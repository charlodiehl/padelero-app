/**
 * PAD-194 — Cambiar rol de un miembro
 *
 * PATCH /api/clubs/:id/members/:userId/role
 *   Cambia el rol de un miembro. Solo owner puede cambiar roles de admins.
 *   Admin puede cambiar roles de staff/coach/viewer.
 *
 * DELETE /api/clubs/:id/members/:userId
 *   Remueve (soft delete) a un miembro del club.
 *   Solo owner puede remover admins. Admin puede remover staff/coach/viewer.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireClubRole, ClubRole } from '@/lib/club-auth'

type Params = { params: { id: string; userId: string } }

export async function PATCH(request: NextRequest, { params }: Params) {
  const { id: clubId, userId: targetUserId } = params

  const actor = await requireClubRole(request, clubId, ['owner', 'admin'])
  if (!actor) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const { rol: nuevoRol } = await request.json()

  const rolesValidos: ClubRole[] = ['admin', 'staff', 'coach', 'viewer']
  if (!rolesValidos.includes(nuevoRol)) {
    return NextResponse.json({ error: 'Rol inválido' }, { status: 400 })
  }

  // No se puede cambiar el propio rol
  if (actor.user_id === targetUserId) {
    return NextResponse.json({ error: 'No podés cambiar tu propio rol' }, { status: 400 })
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

  // Admin no puede modificar a otros admins ni owners
  if (actor.rol === 'admin' && (targetMember.rol === 'owner' || targetMember.rol === 'admin')) {
    return NextResponse.json({ error: 'No tenés permisos para modificar este miembro' }, { status: 403 })
  }

  // Admin no puede asignar rol admin
  if (actor.rol === 'admin' && nuevoRol === 'admin') {
    return NextResponse.json({ error: 'Admin no puede asignar el rol admin' }, { status: 403 })
  }

  const { error: updateError } = await supabase
    .from('club_members')
    .update({ rol: nuevoRol })
    .eq('club_id', clubId)
    .eq('user_id', targetUserId)

  if (updateError) {
    return NextResponse.json({ error: 'Error actualizando rol' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, rol: nuevoRol })
}
