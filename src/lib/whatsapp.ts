/**
 * WhatsApp notification client via Kapso API
 * PAD-30 — Notificaciones WhatsApp para reservas
 *
 * Kapso API docs: https://docs.kapso.ai
 * Env vars required:
 *   KAPSO_API_KEY           — clave de la API de Kapso
 *   NEXT_PUBLIC_WHATSAPP_BOT_PHONE — teléfono del bot (+541130049724)
 *   NEXT_PUBLIC_MOCK_WHATSAPP      — "true" para desarrollo sin envío real
 */

const KAPSO_BASE_URL = 'https://api.kapso.ai/v1'
const MOCK_MODE = process.env.NEXT_PUBLIC_MOCK_WHATSAPP === 'true'

export interface WhatsAppMessage {
  to: string // número destino en formato E.164, ej: +541155443322
  body: string
  type?: 'text' | 'template'
}

export interface WhatsAppResult {
  success: boolean
  messageId?: string
  error?: string
  mocked?: boolean
}

/**
 * Normaliza un número de teléfono argentino al formato E.164 para WhatsApp.
 * Acepta: 11-55443322, 1155443322, +541155443322, 541155443322
 */
export function normalizePhoneAR(phone: string): string | null {
  if (!phone) return null
  const digits = phone.replace(/\D/g, '')

  // Ya tiene código de país Argentina (54)
  if (digits.startsWith('54') && digits.length === 12) {
    return `+${digits}`
  }
  // Número local de 10 dígitos (sin 0)
  if (digits.length === 10) {
    return `+54${digits}`
  }
  // Número con 0 adelante (011...)
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+54${digits.substring(1)}`
  }
  return null
}

/**
 * Envía un mensaje WhatsApp vía Kapso API.
 */
export async function sendWhatsApp(msg: WhatsAppMessage): Promise<WhatsAppResult> {
  const to = normalizePhoneAR(msg.to)
  if (!to) {
    return { success: false, error: `Número inválido: ${msg.to}` }
  }

  if (MOCK_MODE) {
    console.log(`[WhatsApp MOCK] Para: ${to}\nMensaje: ${msg.body}`)
    return { success: true, messageId: `mock_${Date.now()}`, mocked: true }
  }

  const apiKey = process.env.KAPSO_API_KEY
  if (!apiKey) {
    return { success: false, error: 'KAPSO_API_KEY no configurada' }
  }

  try {
    const response = await fetch(`${KAPSO_BASE_URL}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to,
        type: msg.type ?? 'text',
        text: { body: msg.body },
      }),
    })

    if (!response.ok) {
      const errorBody = await response.text()
      return { success: false, error: `Kapso API ${response.status}: ${errorBody}` }
    }

    const data = await response.json()
    return { success: true, messageId: data.id ?? data.messageId ?? data.message_id }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return { success: false, error: message }
  }
}

// ─── Templates de mensajes en español argentino ───────────────────────────────

export interface ReservaInfo {
  jugadorNombre: string
  clubNombre: string
  canchaNombre: string
  fecha: string   // ej: "lunes 5 de mayo"
  horaInicio: string // ej: "20:00"
  horaFin: string    // ej: "21:30"
  precio?: number
}

export function msgConfirmacion(r: ReservaInfo): string {
  const precio = r.precio ? `\n💰 Total: $${r.precio.toLocaleString('es-AR')}` : ''
  return (
    `✅ *Reserva confirmada* — ${r.clubNombre}\n\n` +
    `👤 Hola ${r.jugadorNombre}!\n` +
    `📅 *${r.fecha}* de ${r.horaInicio} a ${r.horaFin}\n` +
    `🎾 ${r.canchaNombre}${precio}\n\n` +
    `Nos vemos en la cancha! 🏟️\n` +
    `_Padelero.app_`
  )
}

export function msgRecordatorio24h(r: ReservaInfo): string {
  return (
    `⏰ *Recordatorio de reserva*\n\n` +
    `Hola ${r.jugadorNombre}, mañana jugas!\n\n` +
    `📅 *${r.fecha}* de ${r.horaInicio} a ${r.horaFin}\n` +
    `🏟️ ${r.clubNombre} — ${r.canchaNombre}\n\n` +
    `Te esperamos! 🎾\n` +
    `_Padelero.app_`
  )
}

export function msgCancelacion(r: ReservaInfo): string {
  return (
    `❌ *Reserva cancelada*\n\n` +
    `Hola ${r.jugadorNombre}, tu reserva en ${r.clubNombre} fue cancelada.\n\n` +
    `📅 ${r.fecha} — ${r.horaInicio} a ${r.horaFin}\n\n` +
    `Podés hacer una nueva reserva en *padelero.app* 🎾\n` +
    `_Padelero.app_`
  )
}

/** Formatea una fecha ISO a texto legible en español argentino */
export function formatFechaAR(fechaISO: string, horaInicio?: string): string {
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
  const meses = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ]
  const d = new Date(`${fechaISO}T${horaInicio ?? '00:00'}`)
  return `${dias[d.getDay()]} ${d.getDate()} de ${meses[d.getMonth()]}`
}

/** Formatea hora HH:MM:SS a HH:MM */
export function formatHora(hora: string): string {
  return hora.substring(0, 5)
}
