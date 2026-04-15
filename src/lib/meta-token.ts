/**
 * Helper para obtener el access token activo de Meta/Instagram.
 * PAD-48 — usa la tabla `meta_tokens` creada por PAD-47 (Fran).
 *
 * Prioridad:
 *   1. Supabase `meta_tokens` (token del OAuth flow completo)
 *   2. META_PAGE_ACCESS_TOKEN env var (modo desarrollo/test)
 *   3. Error si nada disponible
 */

import { createClient } from '@supabase/supabase-js'

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export interface MetaTokenRow {
  ig_account_id: string
  access_token: string
  expires_at: string
  updated_at: string
}

/**
 * Devuelve el access token activo para la cuenta de Instagram.
 * Fallback a variable de entorno para dev.
 */
export async function getActiveToken(igAccountId?: string): Promise<string> {
  const accountId = igAccountId ?? process.env.META_INSTAGRAM_ACCOUNT_ID ?? 'default'

  // Intentar leer desde Supabase primero
  try {
    const supabase = getSupabaseAdmin()
    const { data, error } = await supabase
      .from('meta_tokens')
      .select('access_token, expires_at')
      .eq('ig_account_id', accountId)
      .single()

    if (!error && data?.access_token) {
      // Verificar que el token no esté expirado
      const expiresAt = new Date(data.expires_at).getTime()
      const now = Date.now()
      // Alertar si expira en menos de 7 días
      if (expiresAt - now < 7 * 24 * 60 * 60 * 1000) {
        console.warn('[Meta Token] Token expira pronto:', data.expires_at)
      }
      if (expiresAt > now) {
        return data.access_token
      }
      console.warn('[Meta Token] Token expirado, usando fallback env var')
    }
  } catch (err) {
    console.warn('[Meta Token] Error leyendo Supabase, usando env var:', err)
  }

  // Fallback a variable de entorno (útil para dev)
  const envToken = process.env.META_PAGE_ACCESS_TOKEN
  if (envToken) return envToken

  throw new Error(
    'No hay token de Meta disponible. Completar OAuth en /api/meta/auth o configurar META_PAGE_ACCESS_TOKEN.'
  )
}

export function getIGAccountId(): string {
  const id = process.env.META_INSTAGRAM_ACCOUNT_ID
  if (!id) throw new Error('META_INSTAGRAM_ACCOUNT_ID no configurado.')
  return id
}
