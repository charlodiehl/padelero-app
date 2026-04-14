import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { sendWhatsAppChallenge } from '@/lib/whatsapp-challenges';

interface SendChallengeBody {
  challenger_id: string;
  challenged_id: string;
  club_id?: string;
  fecha_propuesta: string; // YYYY-MM-DD
  hora_propuesta: string;  // HH:MM
  cancha_id?: string;
  mensaje?: string;
}

/**
 * POST /api/challenges/send
 *
 * Envía un desafío de un jugador a otro.
 * - Valida que no haya un desafío pending entre los mismos jugadores
 * - Crea el challenge con expira_at = NOW() + 24h
 * - Notifica al jugador desafiado por WhatsApp
 */
export async function POST(req: NextRequest) {
  let body: SendChallengeBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 });
  }

  const { challenger_id, challenged_id, club_id, fecha_propuesta, hora_propuesta, cancha_id, mensaje } = body;

  if (!challenger_id || !challenged_id || !fecha_propuesta || !hora_propuesta) {
    return NextResponse.json(
      { error: 'challenger_id, challenged_id, fecha_propuesta y hora_propuesta son requeridos' },
      { status: 400 }
    );
  }

  if (challenger_id === challenged_id) {
    return NextResponse.json({ error: 'No podés desafiarte a vos mismo' }, { status: 400 });
  }

  // Verificar que el jugador desafiado exista
  const { data: challenged, error: userErr } = await supabaseAdmin
    .from('users')
    .select('id, nombre, telefono')
    .eq('id', challenged_id)
    .single();

  if (userErr || !challenged) {
    return NextResponse.json({ error: 'Jugador desafiado no encontrado' }, { status: 404 });
  }

  // Verificar que no haya un desafío pending entre los mismos jugadores en la misma fecha
  const { data: existingChallenge } = await supabaseAdmin
    .from('challenges')
    .select('id')
    .eq('challenger_id', challenger_id)
    .eq('challenged_id', challenged_id)
    .eq('fecha_propuesta', fecha_propuesta)
    .eq('estado', 'pending')
    .maybeSingle();

  if (existingChallenge) {
    return NextResponse.json(
      { error: 'Ya existe un desafío pendiente con este jugador para esa fecha' },
      { status: 409 }
    );
  }

  // Crear el desafío
  const expiraAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { data: challenge, error: insertErr } = await supabaseAdmin
    .from('challenges')
    .insert({
      challenger_id,
      challenged_id,
      club_id: club_id ?? null,
      fecha_propuesta,
      hora_propuesta,
      cancha_id: cancha_id ?? null,
      mensaje: mensaje ?? null,
      estado: 'pending',
      expira_at: expiraAt,
    })
    .select()
    .single();

  if (insertErr || !challenge) {
    console.error('[challenges/send] Error insertando:', insertErr);
    return NextResponse.json({ error: 'Error creando el desafío' }, { status: 500 });
  }

  // Obtener datos del challenger para la notificación
  const { data: challenger } = await supabaseAdmin
    .from('users')
    .select('nombre')
    .eq('id', challenger_id)
    .single();

  // Notificar por WhatsApp si el desafiado tiene teléfono
  let whatsappSent = false;
  if (challenged.telefono) {
    whatsappSent = await sendWhatsAppChallenge({
      to: challenged.telefono,
      challengerName: challenger?.nombre ?? 'Un jugador',
      challengedName: challenged.nombre,
      fechaPropuesta: fecha_propuesta,
      horaPropuesta: hora_propuesta,
      mensaje: mensaje,
      challengeId: challenge.id,
    });
  }

  return NextResponse.json(
    {
      message: 'Desafío enviado',
      challenge,
      whatsapp_sent: whatsappSent,
    },
    { status: 201 }
  );
}
