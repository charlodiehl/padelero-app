/**
 * GET /api/meta/auth
 *
 * Inicia el flujo OAuth 2.0 con Meta.
 * Redirige al usuario a la pantalla de autorización de Facebook.
 *
 * Uso:
 *   Navegar a http://localhost:3000/api/meta/auth
 *
 * Env vars requeridas:
 *   META_APP_ID           — App ID de la Meta App
 *   NEXT_PUBLIC_APP_URL   — Base URL del app (ej: https://padelero.vercel.app)
 */

import { NextResponse } from 'next/server'
import { buildAuthUrl } from '@/lib/meta-api'
import crypto from 'crypto'

export async function GET() {
  if (!process.env.META_APP_ID) {
    return NextResponse.json(
      { error: 'META_APP_ID no configurado' },
      { status: 500 }
    )
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const redirectUri = `${appUrl}/api/meta/callback`

  // State random para prevenir CSRF
  const state = crypto.randomBytes(16).toString('hex')

  const authUrl = buildAuthUrl(redirectUri, state)

  return NextResponse.redirect(authUrl)
}
