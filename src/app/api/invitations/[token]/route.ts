/**
 * PAD-194 — Validar una invitación por token
 *
 * GET /api/invitations/:token
 *   Devuelve info de la invitación si es válida (pending y no expirada).
 *   No requiere autenticación (para mostrar la pantalla de aceptar).
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

type Params = { params: { token: string } }

export async function GET(_request: NextRequest, { params }: Params) {
  const { token } = params

  const supabase = getSupabaseAdmin()

  const { data: invitation, error } = await supabase
    .from('club_invitations')
    .select(`
      id,
      club_id,
      email_invitado,
      rol,
      estado,
      expira_at,
      clubes (
        id,
        nombre
      )
    `)
    .eq('token', token)
    .single()

  if (error || !invitation) {
    return NextResponse.json({ error: 'Invitación no encontrada' }, { status: 404 })
  }

  if (invitation.estado !== 'pending') {
    return NextResponse.json({ error: 'Invitación ya fue usada o cancelada' }, { status: 410 })
  }

  if (new Date(invitation.expira_at) < new Date()) {
    // Marcar como expirada
    await supabase
      .from('club_invitations')
      .update({ estado: 'expired' })
      .eq('id', invitation.id)

    return NextResponse.json({ error: 'Invitación expirada' }, { status: 410 })
  }

  return NextResponse.json({ invitation })
}
