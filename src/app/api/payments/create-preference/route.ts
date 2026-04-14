import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { createPaymentPreference } from '@/lib/mercadopago';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { reservaId } = body;

    if (!reservaId) {
      return NextResponse.json({ error: 'reservaId es requerido' }, { status: 400 });
    }

    // 1. Buscar la reserva con datos de la cancha
    const { data: reserva, error: reservaError } = await supabaseAdmin
      .from('reservas')
      .select('id, club_id, cancha_id, fecha, hora_inicio, hora_fin, precio_total, estado')
      .eq('id', reservaId)
      .single();

    if (reservaError || !reserva) {
      return NextResponse.json({ error: 'Reserva no encontrada' }, { status: 404 });
    }

    if (reserva.estado !== 'pendiente_pago') {
      return NextResponse.json(
        { error: `La reserva no está en estado pendiente_pago (estado actual: ${reserva.estado})` },
        { status: 409 }
      );
    }

    // 2. Buscar la cancha para el título
    const { data: cancha } = await supabaseAdmin
      .from('canchas')
      .select('nombre')
      .eq('id', reserva.cancha_id)
      .single();

    // 3. Buscar la config de MP del club
    const { data: mpConfig, error: mpError } = await supabaseAdmin
      .from('club_mp_config')
      .select('mp_access_token, activo')
      .eq('club_id', reserva.club_id)
      .single();

    if (mpError || !mpConfig) {
      return NextResponse.json(
        { error: 'Este club no tiene MercadoPago configurado' },
        { status: 422 }
      );
    }

    if (!mpConfig.activo) {
      return NextResponse.json(
        { error: 'El pago online no está habilitado para este club' },
        { status: 422 }
      );
    }

    if (!mpConfig.mp_access_token) {
      return NextResponse.json(
        { error: 'Credenciales de MercadoPago no configuradas para este club' },
        { status: 500 }
      );
    }

    // 4. Crear preferencia en MercadoPago
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://padelero.app';
    const nombreCancha = cancha?.nombre ?? 'Cancha';
    const horaInicio = reserva.hora_inicio.slice(0, 5); // "10:00:00" → "10:00"
    const horaFin = reserva.hora_fin.slice(0, 5);

    const result = await createPaymentPreference(
      {
        reservaId: reserva.id,
        titulo: `${nombreCancha} – Padelero.app`,
        monto: reserva.precio_total,
        fechaReserva: reserva.fecha,
        horaInicio,
        horaFin,
        baseUrl,
      },
      mpConfig.mp_access_token
    );

    // 5. Guardar el preferenceId en la reserva para trazabilidad
    await supabaseAdmin
      .from('reservas')
      .update({ mercadopago_payment_id: result.preferenceId })
      .eq('id', reservaId);

    const useSandbox = process.env.NODE_ENV !== 'production';

    return NextResponse.json({
      preferenceId: result.preferenceId,
      initPoint: useSandbox ? result.sandboxInitPoint : result.initPoint,
    });
  } catch (err) {
    console.error('[create-preference] Error:', err);
    return NextResponse.json({ error: 'Error interno al crear preferencia de pago' }, { status: 500 });
  }
}
