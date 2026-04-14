/**
 * Helper para notificaciones WhatsApp de desafíos — PAD-155
 * Usa Twilio (mismo patrón que waitlist/notify)
 */

interface ChallengeNotifParams {
  to: string;
  challengerName: string;
  challengedName: string;
  fechaPropuesta: string; // YYYY-MM-DD
  horaPropuesta: string;  // HH:MM
  mensaje?: string;
  challengeId: string;
}

export async function sendWhatsAppChallenge(params: ChallengeNotifParams): Promise<boolean> {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM;

  if (!twilioSid || !twilioToken || !twilioFrom) {
    console.warn('[whatsapp-challenges] Twilio no configurado — saltando notificación');
    return false;
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';
  const acceptUrl = `${appUrl}/desafios/${params.challengeId}/responder`;

  const mensajeExtra = params.mensaje ? `\n\n"${params.mensaje}"` : '';
  const body =
    `🏓 ¡Hola ${params.challengedName}! ` +
    `${params.challengerName} te desafió a un partido de pádel.${mensajeExtra}\n\n` +
    `📅 Fecha propuesta: ${formatFecha(params.fechaPropuesta)} a las ${params.horaPropuesta}h\n\n` +
    `Tenés 24hs para aceptar o rechazar: ${acceptUrl}`;

  try {
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: `whatsapp:${twilioFrom}`,
          To: `whatsapp:${params.to}`,
          Body: body,
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.error('[whatsapp-challenges] Error Twilio:', err);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[whatsapp-challenges] Error enviando WhatsApp:', err);
    return false;
  }
}

function formatFecha(fecha: string): string {
  // YYYY-MM-DD -> DD/MM/YYYY
  const [y, m, d] = fecha.split('-');
  return `${d}/${m}/${y}`;
}
