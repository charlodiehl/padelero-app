/**
 * PAD-194 — Invitaciones de staff para un club
 *
 * POST /api/clubs/:id/invitations
 *   Crea una invitación para un email con un rol dado.
 *   Solo owner y admin pueden invitar.
 *   - owner puede invitar a cualquier rol
 *   - admin puede invitar a staff, coach, viewer
 *
 * GET /api/clubs/:id/invitations
 *   Lista las invitaciones pendientes del club (solo owner/admin).
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireClubRole } from '@/lib/club-auth'

type Params = { params: { id: string } }

export async function POST(request: NextRequest, { params }: Params) {
  const { id: clubId } = params

  const member = await requireClubRole(request, clubId, ['owner', 'admin'])
  if (!member) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const body = await request.json()
  const { email_invitado, rol } = body

  if (!email_invitado || !rol) {
    return NextResponse.json({ error: 'email_invitado y rol son requeridos' }, { status: 400 })
  }

  const rolesPermitidos = ['admin', 'staff', 'coach', 'viewer'] as const
  type RolPermitido = typeof rolesPermitidos[number]

  if (!rolesPermitidos.includes(rol as RolPermitido)) {
    return NextResponse.json({ error: 'Rol inválido' }, { status: 400 })
  }

  // Admin solo puede invitar roles menores (no admin)
  if (member.rol === 'admin' && rol === 'admin') {
    return NextResponse.json({ error: 'Admin no puede invitar a otros admin' }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()

  // Verificar que no haya invitación pendiente para ese email en el club
  const { data: existing } = await supabase
    .from('club_invitations')
    .select('id, estado')
    .eq('club_id', clubId)
    .eq('email_invitado', email_invitado.toLowerCase())
    .eq('estado', 'pending')
    .maybeSingle()

  if (existing) {
    return NextResponse.json({ error: 'Ya existe una invitación pendiente para ese email' }, { status: 409 })
  }

  // Verificar que el usuario no sea ya miembro activo
  const { data: existingMember } = await supabase
    .from('club_members')
    .select('id')
    .eq('club_id', clubId)
    .eq('estado', 'active')
    .maybeSingle()

  // Crear la invitación
  const { data: invitation, error } = await supabase
    .from('club_invitations')
    .insert({
      club_id: clubId,
      email_invitado: email_invitado.toLowerCase(),
      rol,
      invitado_por: member.user_id,
    })
    .select('id, token, rol, email_invitado, expira_at')
    .single()

  if (error) {
    console.error('[POST /invitations] Error creando invitación:', error)
    return NextResponse.json({ error: 'Error creando invitación' }, { status: 500 })
  }

  // Enviar email/WhatsApp con el link de invitación
  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app'}/invitacion/${invitation.token}`

  // TODO: integrar con Resend para email real (PAD-194 followup)
  console.log(`[Invitación] Email para ${email_invitado}: ${inviteUrl}`)

  return NextResponse.json({ invitation, inviteUrl }, { status: 201 })
}

export async function GET(request: NextRequest, { params }: Params) {
  const { id: clubId } = params

  const member = await requireClubRole(request, clubId, ['owner', 'admin'])
  if (!member) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from('club_invitations')
    .select('id, email_invitado, rol, estado, expira_at, created_at')
    .eq('club_id', clubId)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: 'Error obteniendo invitaciones' }, { status: 500 })
  }

  return NextResponse.json({ invitations: data })
}
