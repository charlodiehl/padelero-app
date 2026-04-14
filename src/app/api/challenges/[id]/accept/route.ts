import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * POST /api/challenges/[id]/accept
 *
 * El jugador desafiado acepta el desafío.
 * - Valida que el challenge exista y esté pending
 * - Busca slot disponible en reservas si hay cancha y fecha/hora
 * - Actualiza estado a 'accepted'
 * - Crea una reserva automáticamente si hay slot disponible
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: challengeId } = params;

  let body: { challenged_id: string; cancha_id?: string } = { challenged_id: '' };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 });
  }

  const { challenged_id } = body;
  if (!challenged_id) {
    return NextResponse.json({ error: 'challenged_id es requerido' }, { status: 400 });
  }

  // Fetch challenge
  const { data: challenge, error: fetchErr } = await supabaseAdmin
    .from('challenges')
    .select('*')
    .eq('id', challengeId)
    .single();

  if (fetchErr || !challenge) {
    return NextResponse.json({ error: 'Desafío no encontrado' }, { status: 404 });
  }

  if (challenge.challenged_id !== challenged_id) {
    return NextResponse.json({ error: 'No sos el jugador desafiado' }, { status: 403 });
  }

  if (challenge.estado !== 'pending') {
    return NextResponse.json(
      { error: `El desafío ya fue ${challenge.estado}` },
      { status: 409 }
    );
  }

  if (new Date(challenge.expira_at) < new Date()) {
    // Expirar y retornar error
    await supabaseAdmin
      .from('challenges')
      .update({ estado: 'expired' })
      .eq('id', challengeId);
    return NextResponse.json({ error: 'El desafío expiró' }, { status: 410 });
  }

  // Intentar crear reserva automática si hay datos suficientes
  let reservaId: string | null = null;
  const canchaId = body.cancha_id ?? challenge.cancha_id;

  if (canchaId && challenge.fecha_propuesta && challenge.hora_propuesta) {
    // Buscar si el slot está disponible (no hay reserva activa en esa cancha/fecha/hora)
    const { data: slotOcupado } = await supabaseAdmin
      .from('reservas')
      .select('id')
      .eq('cancha_id', canchaId)
      .eq('fecha', challenge.fecha_propuesta)
      .eq('hora_inicio', challenge.hora_propuesta)
      .in('estado', ['confirmada', 'pendiente'])
      .maybeSingle();

    if (!slotOcupado) {
      // Crear reserva automáticamente
      const { data: nuevaReserva, error: reservaErr } = await supabaseAdmin
        .from('reservas')
        .insert({
          cancha_id: canchaId,
          usuario_id: challenge.challenger_id,
          fecha: challenge.fecha_propuesta,
          hora_inicio: challenge.hora_propuesta,
          estado: 'confirmada',
          origen: 'challenge',
          challenge_id: challengeId,
        })
        .select('id')
        .single();

      if (!reservaErr && nuevaReserva) {
        reservaId = nuevaReserva.id;
      }
    }
  }

  // Actualizar challenge a accepted
  const { error: updateErr } = await supabaseAdmin
    .from('challenges')
    .update({
      estado: 'accepted',
      reserva_id: reservaId,
    })
    .eq('id', challengeId);

  if (updateErr) {
    console.error('[challenges/accept] Error actualizando:', updateErr);
    return NextResponse.json({ error: 'Error aceptando el desafío' }, { status: 500 });
  }

  return NextResponse.json({
    message: 'Desafío aceptado',
    challenge_id: challengeId,
    reserva_id: reservaId,
    reserva_creada: !!reservaId,
  });
}
