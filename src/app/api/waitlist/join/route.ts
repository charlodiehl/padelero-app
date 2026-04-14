import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { JoinWaitlistRequest } from '@/types/waitlist';

// POST /api/waitlist/join
// Unirse a la lista de espera de un slot ocupado
export async function POST(req: NextRequest) {
  try {
    const body: JoinWaitlistRequest = await req.json();
    const { reserva_slot_id, usuario_id, club_id, fecha_turno, hora_inicio, telefono } = body;

    if (!reserva_slot_id || !usuario_id || !club_id || !fecha_turno || !hora_inicio) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos: reserva_slot_id, usuario_id, club_id, fecha_turno, hora_inicio' },
        { status: 400 }
      );
    }

    // Verificar si el usuario ya está en la lista para este slot
    const { data: existing } = await supabaseAdmin
      .from('waitlist_entries')
      .select('id, estado')
      .eq('reserva_slot_id', reserva_slot_id)
      .eq('usuario_id', usuario_id)
      .in('estado', ['waiting', 'notified'])
      .single();

    if (existing) {
      return NextResponse.json(
        { error: 'El usuario ya está en la lista de espera para este slot' },
        { status: 409 }
      );
    }

    // Obtener la próxima posición disponible
    const { count } = await supabaseAdmin
      .from('waitlist_entries')
      .select('*', { count: 'exact', head: true })
      .eq('reserva_slot_id', reserva_slot_id)
      .in('estado', ['waiting', 'notified']);

    const posicion = (count ?? 0) + 1;

    const { data, error } = await supabaseAdmin
      .from('waitlist_entries')
      .insert({
        reserva_slot_id,
        usuario_id,
        club_id,
        fecha_turno,
        hora_inicio,
        posicion,
        telefono: telefono ?? null,
        estado: 'waiting',
      })
      .select()
      .single();

    if (error) {
      console.error('[waitlist/join] Error insertando:', error);
      return NextResponse.json({ error: 'No se pudo registrar en la lista de espera' }, { status: 500 });
    }

    return NextResponse.json({ entry: data, posicion }, { status: 201 });
  } catch (err) {
    console.error('[waitlist/join] Error inesperado:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

// DELETE /api/waitlist/join?entryId=xxx
// Salir de la lista de espera
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const entryId = searchParams.get('entryId');
    const usuarioId = searchParams.get('usuario_id');

    if (!entryId || !usuarioId) {
      return NextResponse.json({ error: 'Faltan entryId y usuario_id' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('waitlist_entries')
      .update({ estado: 'cancelled' })
      .eq('id', entryId)
      .eq('usuario_id', usuarioId)
      .in('estado', ['waiting', 'notified']);

    if (error) {
      console.error('[waitlist/join DELETE] Error:', error);
      return NextResponse.json({ error: 'No se pudo cancelar la entrada' }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[waitlist/join DELETE] Error inesperado:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
