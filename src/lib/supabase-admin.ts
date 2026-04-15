import { createClient } from '@supabase/supabase-js'

/**
 * Cliente de Supabase con service role (bypass de RLS).
 * Solo para uso en rutas de API server-side.
 */
export function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}
