/**
 * Middleware de autorización basada en roles del club.
 * PAD-197 — verifica que el usuario sea admin/owner de un club.
 *
 * Tabla: club_members (club_id, user_id, rol, estado)
 * Roles: owner > admin > staff > coach > viewer
 */

import { NextRequest } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from './supabase-admin'

export type ClubRole = 'owner' | 'admin' | 'staff' | 'coach' | 'viewer'

export interface ClubMember {
  id: string
  user_id: string
  club_id: string
  rol: ClubRole
  estado: string
}

/** Extrae el user_id del JWT en el header Authorization. */
export async function getAuthUserId(request: NextRequest): Promise<string | null> {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null

  const token = authHeader.slice(7)
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const { data } = await supabase.auth.getUser(token)
  return data.user?.id ?? null
}

/**
 * Valida que el usuario autenticado sea miembro activo del club
 * con uno de los roles requeridos.
 *
 * @returns ClubMember si está autorizado, null si no.
 */
export async function requireClubRole(
  request: NextRequest,
  clubId: string,
  roles: ClubRole[]
): Promise<ClubMember | null> {
  const userId = await getAuthUserId(request)
  if (!userId) return null

  const supabase = getSupabaseAdmin()
  const { data } = await supabase
    .from('club_members')
    .select('id, user_id, club_id, rol, estado')
    .eq('club_id', clubId)
    .eq('user_id', userId)
    .eq('estado', 'active')
    .single()

  if (!data) return null
  if (!roles.includes(data.rol as ClubRole)) return null

  return data as ClubMember
}
