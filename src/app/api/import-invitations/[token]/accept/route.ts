// PAD-200: POST /api/import-invitations/:token/accept
// El jugador acepta la invitación y activa su cuenta

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export async function POST(
  _request: NextRequest,
  { params }: { params: { token: string } }
) {
  const supabase = getSupabaseAdmin()

  const { data: invitation, error } = await supabase
    .from('import_invitations')
    .select('*')
    .eq('token', params.token)
    .single()

  if (error || !invitation) {
    return NextResponse.json({ error: 'Invitación inválida o expirada' }, { status: 404 })
  }

  if (invitation.aceptado_at) {
    return NextResponse.json({ error: 'Esta invitación ya fue aceptada' }, { status: 409 })
  }

  // Marcar como aceptada
  const { error: updateError } = await supabase
    .from('import_invitations')
    .update({ aceptado_at: new Date().toISOString() })
    .eq('token', params.token)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({
    message: 'Invitación aceptada. Tu cuenta está activa.',
    nombre: invitation.nombre,
    email: invitation.email,
  })
}
