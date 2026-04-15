/**
 * Cliente de Web Push Notifications.
 * PAD-197 — usado para comunicados masivos del club.
 *
 * Requiere:
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY
 *   VAPID_PRIVATE_KEY
 *   VAPID_EMAIL
 *
 * Tabla: push_subscriptions (usuario_id, endpoint, p256dh, auth, activa)
 */

import { getSupabaseAdmin } from './supabase-admin'

export interface PushPayload {
  title: string
  body: string
  url?: string
  tipo: string
}

export interface PushResult {
  success: boolean
  error?: string
}

export async function sendPushToUser(
  usuarioId: string,
  payload: PushPayload
): Promise<PushResult> {
  // Mock mode si VAPID no está configurado
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY
  const vapidEmail = process.env.VAPID_EMAIL

  if (!vapidPublic || !vapidPrivate || !vapidEmail) {
    console.log('[Push MOCK] Usuario:', usuarioId)
    console.log('[Push MOCK] Payload:', payload)
    return { success: true }
  }

  const supabase = getSupabaseAdmin()

  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('endpoint, p256dh, auth')
    .eq('usuario_id', usuarioId)
    .eq('activa', true)

  if (error || !subs?.length) {
    return { success: false, error: error?.message ?? 'Sin suscripciones activas' }
  }

  try {
    const webpush = await import('web-push')
    webpush.default.setVapidDetails(`mailto:${vapidEmail}`, vapidPublic, vapidPrivate)

    for (const sub of subs) {
      try {
        await webpush.default.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          JSON.stringify({ title: payload.title, body: payload.body, url: payload.url ?? '/' })
        )
      } catch (err: unknown) {
        // Endpoint expirado → desactivar
        const httpCode = (err as { statusCode?: number }).statusCode
        if (httpCode === 404 || httpCode === 410) {
          await supabase
            .from('push_subscriptions')
            .update({ activa: false })
            .eq('endpoint', sub.endpoint)
        }
      }
    }

    return { success: true }
  } catch (e) {
    return { success: false, error: String(e) }
  }
}
