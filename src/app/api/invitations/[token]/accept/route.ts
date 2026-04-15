/**
 * PAD-194 — Aceptar una invitación al club
 *
 * POST /api/invitations/:token/accept
 *   El usuario autenticado acepta la invitación.
 *   Si el email no coincide, se rechaza (seguridad).
 *   Crea un registro en club_members y marca la invitación como accepted.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { getAuthUserId } from '@/lib/club-auth'

type Params = { params: { token: string } }

export async function POST(request: NextRequest, { params }: Params) {
  const { token } = params

  const userId = await getAuthUserId(request)
  if (!userId) {
    return NextResponse.json({ error: 'Sesión requerida' }, { status: 401 })
  }

  const supabase = getSupabaseAdmin()

  // Obtener la invitación
  const { data: invitation, error: fetchError } = await supabase
    .from('club_invitations')
    .select('id, club_id, email_invitado, rol, estado, expira_at')
    .eq('token', token)
    .single()

  if (fetchError || !invitation) {
    return NextResponse.json({ error: 'Invitación no encontrada' }, { status: 404 })
  }

  if (invitation.estado !== 'pending') {
    return NextResponse.json({ error: 'Invitación ya fue usada' }, { status: 410 })
  }

  if (new Date(invitation.expira_at) < new Date()) {
    await supabase
      .from('club_invitations')
      .update({ estado: 'expired' })
      .eq('id', invitation.id)
    return NextResponse.json({ error: 'Invitación expirada' }, { status: 410 })
  }

  // Verificar que el usuario tenga el email de la invitación
  const { data: authUser } = await supabase.auth.admin.getUserById(userId)
  if (!authUser?.user?.email) {
    return NextResponse.json({ error: 'No se pudo verificar el email del usuario' }, { status: 500 })
  }

  if (authUser.user.email.toLowerCase() !== invitation.email_invitado.toLowerCase()) {
    return NextResponse.json({
      error: 'Este link de invitación es para otro email'
    }, { status: 403 })
  }

  // Verificar que no sea ya miembro activo
  const { data: existing } = await supabase
    .from('club_members')
    .select('id, rol')
    .eq('club_id', invitation.club_id)
    .eq('user_id', userId)
    .maybeSingle()

  if (existing) {
    return NextResponse.json({
      error: 'Ya sos miembro de este club',
      rol: existing.rol
    }, { status: 409 })
  }

  // Crear el member y marcar la invitación como accepted en una transacción lógica
  const { error: memberError } = await supabase
    .from('club_members')
    .insert({
      club_id: invitation.club_id,
      user_id: userId,
      rol: invitation.rol,
      estado: 'active',
      invited_at: new Date().toISOString(),
      joined_at: new Date().toISOString(),
    })

  if (memberError) {
    console.error('[accept] Error creando member:', memberError)
    return NextResponse.json({ error: 'Error al aceptar la invitación' }, { status: 500 })
  }

  await supabase
    .from('club_invitations')
    .update({ estado: 'accepted' })
    .eq('id', invitation.id)

  return NextResponse.json({
    ok: true,
    club_id: invitation.club_id,
    rol: invitation.rol,
  })
}
