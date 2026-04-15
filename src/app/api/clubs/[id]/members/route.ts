/**
 * PAD-194 — Listado de miembros de un club
 *
 * GET /api/clubs/:id/members
 *   Devuelve los miembros activos del club.
 *   Requiere ser miembro activo del club.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { requireClubRole } from '@/lib/club-auth'

type Params = { params: { id: string } }

export async function GET(request: NextRequest, { params }: Params) {
  const { id: clubId } = params

  const member = await requireClubRole(request, clubId, ['owner', 'admin', 'staff', 'coach', 'viewer'])
  if (!member) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from('club_members')
    .select(`
      id,
      user_id,
      rol,
      estado,
      invited_at,
      joined_at,
      invitado_por
    `)
    .eq('club_id', clubId)
    .neq('estado', 'removed')
    .order('joined_at', { ascending: true })

  if (error) {
    console.error('[GET /members] Error:', error)
    return NextResponse.json({ error: 'Error obteniendo miembros' }, { status: 500 })
  }

  return NextResponse.json({ members: data, myRole: member.rol })
}
