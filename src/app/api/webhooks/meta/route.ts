/**
 * /api/webhooks/meta
 *
 * GET  — verifica el webhook challenge de Meta (hub.verify_token)
 * POST — recibe eventos de Instagram en real-time y los guarda en Supabase
 *
 * Eventos suscriptos: messages, comments, mentions
 *
 * Env vars requeridas:
 *   META_WEBHOOK_VERIFY_TOKEN  — string random para verificar webhook (ej: "padelero_wh_abc123")
 *   NEXT_PUBLIC_SUPABASE_URL   — URL de Supabase
 *   SUPABASE_SERVICE_ROLE_KEY  — Service role key
 *
 * Para probar localmente con ngrok:
 *   ngrok http 3000
 *   → configurar https://<ngrok-url>/api/webhooks/meta en la Meta App
 */

import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

// ─── GET: verificación del webhook challenge ──────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  if (mode === 'subscribe' && token === process.env.META_WEBHOOK_VERIFY_TOKEN) {
    console.log('[Meta Webhook] Verificación OK')
    return new NextResponse(challenge, { status: 200 })
  }

  console.warn('[Meta Webhook] Verificación fallida — token incorrecto o modo inválido')
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}

// ─── POST: recibir eventos de Instagram ──────────────────────────────────────

interface WebhookEntry {
  id: string
  time: number
  messaging?: WebhookMessage[]
  changes?: WebhookChange[]
}

interface WebhookMessage {
  sender: { id: string }
  recipient: { id: string }
  timestamp: number
  message?: { mid: string; text?: string }
}

interface WebhookChange {
  value: {
    media_id?: string
    comment_id?: string
    text?: string
    from?: { id: string; username?: string }
    timestamp?: number
    item?: string
    verb?: string
    parent_id?: string
    mentioned_media_id?: string
  }
  field: string
}

export async function POST(req: NextRequest) {
  let body: { object: string; entry: WebhookEntry[] }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  // Meta solo manda eventos de Instagram (object = 'instagram')
  if (body.object !== 'instagram') {
    return NextResponse.json({ skipped: true, reason: `object=${body.object}` })
  }

  const supabase = getSupabaseAdmin()
  const events: Record<string, unknown>[] = []

  for (const entry of body.entry ?? []) {
    // ── Mensajes directos ──────────────────────────────────────────────────
    for (const msg of entry.messaging ?? []) {
      if (!msg.message) continue
      events.push({
        event_type: 'message',
        ig_account_id: entry.id,
        sender_id: msg.sender.id,
        recipient_id: msg.recipient.id,
        message_id: msg.message.mid,
        text: msg.message.text ?? null,
        timestamp: new Date(msg.timestamp).toISOString(),
        raw_payload: msg,
      })
    }

    // ── Comments y mentions ────────────────────────────────────────────────
    for (const change of entry.changes ?? []) {
      const v = change.value
      if (change.field === 'comments' || change.field === 'mentions') {
        events.push({
          event_type: change.field,
          ig_account_id: entry.id,
          media_id: v.media_id ?? null,
          comment_id: v.comment_id ?? null,
          text: v.text ?? null,
          from_id: v.from?.id ?? null,
          from_username: v.from?.username ?? null,
          timestamp: v.timestamp
            ? new Date(v.timestamp * 1_000).toISOString()
            : new Date().toISOString(),
          raw_payload: v,
        })
      }
    }
  }

  if (events.length > 0) {
    const { error } = await supabase.from('meta_webhook_events').insert(events)
    if (error) {
      console.error('[Meta Webhook] Error guardando eventos:', error.message)
      // Devolvemos 200 igual para evitar que Meta reintente indefinidamente
    } else {
      console.log(`[Meta Webhook] ${events.length} evento(s) guardado(s)`)
    }
  }

  return NextResponse.json({ ok: true, received: events.length })
}
