import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getPaymentDetails } from '@/lib/mercadopago';
import crypto from 'crypto';

/**
 * Verifica la firma HMAC del webhook de MercadoPago.
 * Docs: https://www.mercadopago.com.ar/developers/es/docs/your-integrations/notifications/webhooks
 */
function verifyWebhookSignature(req: NextRequest, rawBody: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) {
    // En desarrollo sin secret configurado, no verificamos
    console.warn('[webhook] MP_WEBHOOK_SECRET no configurado — saltando verificación');
    return true;
  }

  const xSignature = req.headers.get('x-signature');
  const xRequestId = req.headers.get('x-request-id');
  const dataId = new URL(req.url).searchParams.get('data.id') ?? '';

  if (!xSignature) return false;

  // MP envía "ts=<timestamp>,v1=<hmac>"
  const parts = Object.fromEntries(
    xSignature.split(',').map((part) => part.split('=') as [string, string])
  );
  const ts = parts['ts'];
  const v1 = parts['v1'];
  if (!ts || !v1) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

  return crypto.timingSafeEqual(Buffer.from(v1, 'hex'), Buffer.from(expected, 'hex'));
}

export async function POST(req: NextRequest) {
  let rawBody = '';
  try {
    rawBody = await req.text();
    const body = JSON.parse(rawBody);

    // MP envía distintos tipos de notificación
    const { type, data } = body;

    // Solo nos interesan eventos de pago
    if (type !== 'payment') {
      return NextResponse.json({ received: true });
    }

    if (!verifyWebhookSignature(req, rawBody)) {
      console.error('[webhook] Firma inválida');
      return NextResponse.json({ error: 'Firma inválida' }, { status: 401 });
    }

    const paymentId: string = data?.id;
    if (!paymentId) {
      return NextResponse.json({ error: 'payment id faltante' }, { status: 400 });
    }

    // Buscar la reserva por preference id (guardado al crear la preferencia)
    // MP no envía el access token del club en el webhook, así que buscamos el club desde la reserva
    const { data: reserva, error: reservaError } = await supabaseAdmin
      .from('reservas')
      .select('id, club_id, estado')
      .eq('mercadopago_payment_id', paymentId)  // puede ser preferenceId o paymentId
      .maybeSingle();

    // Si no lo encontramos por paymentId, puede ser que el payment ID sea diferente al preference ID
    // En ese caso, usamos el external_reference del pago para encontrar la reserva
    let reservaFinal = reserva;

    if (!reserva && !reservaError) {
      // Buscar el access token de algún club activo para consultar el pago
      // (necesitamos el access token del club para consultar el pago a MP)
      const { data: mpConfig } = await supabaseAdmin
        .from('club_mp_config')
        .select('club_id, mp_access_token')
        .eq('activo', true)
        .limit(1)
        .single();

      if (!mpConfig?.mp_access_token) {
        console.error('[webhook] No se encontró config MP para consultar el pago');
        return NextResponse.json({ received: true }); // ACK para que MP no reintente
      }

      const paymentDetails = await getPaymentDetails(paymentId, mpConfig.mp_access_token);
      const externalRef = paymentDetails.external_reference;

      if (!externalRef) {
        return NextResponse.json({ received: true });
      }

      const { data: reservaPorRef } = await supabaseAdmin
        .from('reservas')
        .select('id, club_id, estado')
        .eq('id', externalRef)
        .maybeSingle();

      reservaFinal = reservaPorRef;
    }

    if (!reservaFinal) {
      // No es una reserva de Padelero, ignorar
      return NextResponse.json({ received: true });
    }

    // Buscar el access token del club de esta reserva
    const { data: mpConfig } = await supabaseAdmin
      .from('club_mp_config')
      .select('mp_access_token')
      .eq('club_id', reservaFinal.club_id)
      .single();

    if (!mpConfig?.mp_access_token) {
      return NextResponse.json({ received: true });
    }

    // Consultar detalles del pago a MP para confirmar el estado real
    const paymentDetails = await getPaymentDetails(paymentId, mpConfig.mp_access_token);
    const mpStatus = paymentDetails.status; // "approved" | "rejected" | "pending" | "in_process"
    const montoReal = paymentDetails.transaction_amount ?? 0;

    let nuevoEstado: string | null = null;
    let metodoPago = 'mercadopago';

    switch (mpStatus) {
      case 'approved':
        nuevoEstado = 'confirmada';
        break;
      case 'rejected':
        nuevoEstado = 'cancelada';
        break;
      case 'pending':
      case 'in_process':
        nuevoEstado = 'pendiente_pago'; // mantener
        break;
      default:
        console.warn(`[webhook] Estado MP desconocido: ${mpStatus}`);
    }

    if (nuevoEstado && nuevoEstado !== reservaFinal.estado) {
      await supabaseAdmin
        .from('reservas')
        .update({
          estado: nuevoEstado,
          mercadopago_payment_id: paymentId,
          mp_monto_cobrado: montoReal,
          metodo_pago: metodoPago,
          updated_at: new Date().toISOString(),
        })
        .eq('id', reservaFinal.id);

      console.log(`[webhook] Reserva ${reservaFinal.id} → ${nuevoEstado} (MP ${paymentId})`);
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[webhook] Error:', err);
    // Siempre retornar 200 para que MP no reintente indefinidamente
    return NextResponse.json({ received: true });
  }
}
