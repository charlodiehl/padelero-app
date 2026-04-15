/**
 * PAD-194 — Middleware de autorización para el panel de clubes.
 *
 * Uso:
 *   const member = await requireClubRole(request, clubId, ['owner', 'admin'])
 *   if (!member) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
 */
import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from './supabase-admin'

export type ClubRole = 'owner' | 'admin' | 'staff' | 'coach' | 'viewer'

export interface ClubMember {
  id: string
  club_id: string
  user_id: string
  rol: ClubRole
  estado: string
}

/**
 * Lee el user_id del JWT de Supabase en el header Authorization.
 * Devuelve null si no hay sesión válida.
 */
export async function getAuthUserId(request: NextRequest): Promise<string | null> {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null

  const token = authHeader.slice(7)
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase.auth.getUser(token)
  if (error || !data.user) return null
  return data.user.id
}

/**
 * Verifica que el usuario autenticado tenga uno de los roles permitidos en el club.
 * Devuelve el registro de club_members si está autorizado, null si no.
 *
 * @param request - Next.js request con header Authorization: Bearer <token>
 * @param clubId  - UUID del club
 * @param roles   - Lista de roles permitidos (e.g. ['owner', 'admin'])
 */
export async function requireClubRole(
  request: NextRequest,
  clubId: string,
  roles: ClubRole[]
): Promise<ClubMember | null> {
  const userId = await getAuthUserId(request)
  if (!userId) return null

  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from('club_members')
    .select('id, club_id, user_id, rol, estado')
    .eq('club_id', clubId)
    .eq('user_id', userId)
    .eq('estado', 'active')
    .single()

  if (error || !data) return null
  if (!roles.includes(data.rol as ClubRole)) return null

  return data as ClubMember
}
