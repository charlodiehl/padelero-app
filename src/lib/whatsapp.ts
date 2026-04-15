/**
 * Cliente WhatsApp vía Kapso API.
 * PAD-197 — usado para comunicados masivos del club.
 *
 * En desarrollo: NEXT_PUBLIC_MOCK_WHATSAPP=true → loguea en console.
 */

export interface WhatsAppPayload {
  to: string      // Número en formato E.164, ej: +541155443322
  body: string    // Texto plano del mensaje
}

export interface WhatsAppResult {
  success: boolean
  messageId?: string
  error?: string
}

/** Normaliza números argentinos a formato E.164. */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('54') && digits.length >= 12) return `+${digits}`
  if (digits.startsWith('0') && digits.length === 10) return `+54${digits.slice(1)}`
  if (digits.length === 10) return `+54${digits}`
  return `+${digits}`
}

export async function sendWhatsApp(payload: WhatsAppPayload): Promise<WhatsAppResult> {
  if (process.env.NEXT_PUBLIC_MOCK_WHATSAPP === 'true') {
    console.log('[WhatsApp MOCK] Para:', payload.to)
    console.log('[WhatsApp MOCK] Mensaje:', payload.body)
    return { success: true, messageId: `mock-${Date.now()}` }
  }

  const apiKey = process.env.KAPSO_API_KEY
  if (!apiKey) {
    return { success: false, error: 'KAPSO_API_KEY no configurada' }
  }

  try {
    const res = await fetch('https://api.kapso.ai/v1/messages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ to: payload.to, type: 'text', text: { body: payload.body } }),
    })

    if (!res.ok) {
      const err = await res.text()
      return { success: false, error: err }
    }

    const data = await res.json()
    return { success: true, messageId: data.id }
  } catch (e) {
    return { success: false, error: String(e) }
  }
}
