/**
 * GET /api/meta/callback
 *
 * Handler del callback OAuth de Meta.
 * Recibe el code, lo canjea por access token, y guarda el long-lived token
 * en Supabase (tabla meta_tokens, acceso solo con service role).
 *
 * Env vars requeridas:
 *   META_APP_ID               — App ID de la Meta App
 *   META_APP_SECRET           — App Secret de la Meta App
 *   NEXT_PUBLIC_APP_URL       — Base URL del app
 *   NEXT_PUBLIC_SUPABASE_URL  — URL de Supabase
 *   SUPABASE_SERVICE_ROLE_KEY — Service role key (nunca exponer al cliente)
 */

import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { exchangeCodeForToken, getLongLivedToken } from '@/lib/meta-api'

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')

  if (error) {
    console.error('[Meta OAuth] Error del callback:', error, errorDescription)
    return NextResponse.json(
      { error, description: errorDescription },
      { status: 400 }
    )
  }

  if (!code) {
    return NextResponse.json(
      { error: 'Falta el parámetro code' },
      { status: 400 }
    )
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const redirectUri = `${appUrl}/api/meta/callback`

  // 1. Canjear code por short-lived token
  let shortToken: { access_token: string }
  try {
    shortToken = await exchangeCodeForToken(code, redirectUri)
  } catch (err) {
    console.error('[Meta OAuth] Token exchange error:', err)
    return NextResponse.json(
      { error: 'Error canjeando code por token' },
      { status: 500 }
    )
  }

  // 2. Convertir a long-lived token (60 días)
  let longToken: { access_token: string; expires_in: number }
  try {
    longToken = await getLongLivedToken(shortToken.access_token)
  } catch (err) {
    console.error('[Meta OAuth] Long-lived token error:', err)
    return NextResponse.json(
      { error: 'Error obteniendo long-lived token' },
      { status: 500 }
    )
  }

  // 3. Guardar en Supabase (upsert — una sola fila para la cuenta de Instagram)
  const igAccountId = process.env.META_INSTAGRAM_ACCOUNT_ID ?? 'default'
  const expiresAt = new Date(Date.now() + longToken.expires_in * 1_000).toISOString()

  const supabase = getSupabaseAdmin()
  const { error: dbError } = await supabase
    .from('meta_tokens')
    .upsert(
      {
        ig_account_id: igAccountId,
        access_token: longToken.access_token,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'ig_account_id' }
    )

  if (dbError) {
    console.error('[Meta OAuth] Error guardando token en Supabase:', dbError.message)
    return NextResponse.json(
      { error: 'Error guardando token' },
      { status: 500 }
    )
  }

  console.log(`[Meta OAuth] Token guardado OK para cuenta ${igAccountId}, expira: ${expiresAt}`)

  return NextResponse.json({
    ok: true,
    igAccountId,
    expiresAt,
    message: 'Token guardado correctamente. Podés cerrar esta ventana.',
  })
}
