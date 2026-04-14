import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const WHATSAPP_WINDOW_MINUTES = 15;

// POST /api/waitlist/notify
// Llamado cuando se cancela una reserva.
// Notifica al primer jugador en espera y le da 15 minutos para confirmar.
// En producción: invocar desde el webhook de MercadoPago (estado=cancelada)
// o desde un trigger de Supabase vía pg_net.
export async function POST(req: NextRequest) {
  try {
    // Validar secret para que solo llamadas internas puedan invocar esto
    const secret = req.headers.get('x-waitlist-secret');
    if (secret !== process.env.WAITLIST_NOTIFY_SECRET) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    const { reserva_slot_id } = await req.json();

    if (!reserva_slot_id) {
      return NextResponse.json({ error: 'Falta reserva_slot_id' }, { status: 400 });
    }

    // Buscar el primer jugador en espera (posicion = 1)
    const { data: entry, error: fetchError } = await supabaseAdmin
      .from('waitlist_entries')
      .select('*')
      .eq('reserva_slot_id', reserva_slot_id)
      .eq('estado', 'waiting')
      .order('posicion', { ascending: true })
      .limit(1)
      .single();

    if (fetchError || !entry) {
      // No hay nadie en la lista — el slot queda libre
      return NextResponse.json({ message: 'No hay jugadores en espera para este slot' });
    }

    // Calcular ventana de expiración (15 minutos)
    const expiraAt = new Date(Date.now() + WHATSAPP_WINDOW_MINUTES * 60 * 1000);

    // Actualizar entrada a "notified"
    const { error: updateError } = await supabaseAdmin
      .from('waitlist_entries')
      .update({
        estado: 'notified',
        notificado_at: new Date().toISOString(),
        expira_at: expiraAt.toISOString(),
      })
      .eq('id', entry.id);

    if (updateError) {
      console.error('[waitlist/notify] Error actualizando estado:', updateError);
      return NextResponse.json({ error: 'Error actualizando estado de la entrada' }, { status: 500 });
    }

    // Enviar notificación WhatsApp si el jugador tiene teléfono registrado
    // TODO PAD-30: integrar Twilio cuando esté disponible
    if (entry.telefono) {
      await sendWhatsAppNotification(entry.telefono, entry, expiraAt);
    }

    return NextResponse.json({
      notified: true,
      entry_id: entry.id,
      usuario_id: entry.usuario_id,
      expira_at: expiraAt.toISOString(),
      whatsapp_sent: !!entry.telefono,
    });
  } catch (err) {
    console.error('[waitlist/notify] Error inesperado:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// POST /api/waitlist/notify/expire
// Expira entradas vencidas y notifica al siguiente en la lista
// Llamar periódicamente (e.g. cada 5 minutos via cron)
export async function PUT(req: NextRequest) {
  try {
    const secret = req.headers.get('x-waitlist-secret');
    if (secret !== process.env.WAITLIST_NOTIFY_SECRET) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
    }

    // Buscar entradas notificadas que ya expiraron
    const { data: expired, error } = await supabaseAdmin
      .from('waitlist_entries')
      .select('*')
      .eq('estado', 'notified')
      .lt('expira_at', new Date().toISOString());

    if (error) {
      console.error('[waitlist/notify PUT] Error buscando expiradas:', error);
      return NextResponse.json({ error: 'Error buscando entradas expiradas' }, { status: 500 });
    }

    const processed: string[] = [];

    for (const entry of expired ?? []) {
      // Marcar como expirada
      await supabaseAdmin
        .from('waitlist_entries')
        .update({ estado: 'expired' })
        .eq('id', entry.id);

      // Llamar recursivamente para notificar al siguiente
      const notifyRes = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/api/waitlist/notify`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-waitlist-secret': process.env.WAITLIST_NOTIFY_SECRET ?? '',
          },
          body: JSON.stringify({ reserva_slot_id: entry.reserva_slot_id }),
        }
      );

      if (notifyRes.ok) processed.push(entry.id);
    }

    return NextResponse.json({ expired_count: expired?.length ?? 0, processed });
  } catch (err) {
    console.error('[waitlist/notify PUT] Error inesperado:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// Helper: enviar WhatsApp via Twilio (stub hasta PAD-30)
async function sendWhatsAppNotification(
  telefono: string,
  entry: Record<string, unknown>,
  expiraAt: Date
) {
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_WHATSAPP_FROM;

  if (!twilioSid || !twilioToken || !twilioFrom) {
    console.warn('[waitlist/notify] Twilio no configurado — saltando WhatsApp (PAD-30 pendiente)');
    return;
  }

  const mensaje =
    `¡Hola! Se liberó un turno en Padelero para el ${entry.fecha_turno} a las ${entry.hora_inicio}. ` +
    `Tenés ${WHATSAPP_WINDOW_MINUTES} minutos para confirmar tu reserva antes de que pase al siguiente. ` +
    `Confirmá en la app: ${process.env.NEXT_PUBLIC_APP_URL}/waitlist/confirm/${entry.id}`;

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
          To: `whatsapp:${telefono}`,
          Body: mensaje,
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      console.error('[waitlist/notify] Error Twilio:', err);
    }
  } catch (err) {
    console.error('[waitlist/notify] Error enviando WhatsApp:', err);
  }
}
