import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/waitlist/slot/:slotId
// Devuelve la posición actual en la lista de espera de un slot
export async function GET(
  _req: NextRequest,
  { params }: { params: { slotId: string } }
) {
  const { slotId } = params;

  if (!slotId) {
    return NextResponse.json({ error: 'Falta slotId' }, { status: 400 });
  }

  try {
    const { data, error, count } = await supabaseAdmin
      .from('waitlist_entries')
      .select('id, posicion, estado, usuario_id', { count: 'exact' })
      .eq('reserva_slot_id', slotId)
      .in('estado', ['waiting', 'notified'])
      .order('posicion', { ascending: true });

    if (error) {
      console.error('[waitlist/slot] Error:', error);
      return NextResponse.json({ error: 'No se pudo obtener la lista de espera' }, { status: 500 });
    }

    return NextResponse.json({
      reserva_slot_id: slotId,
      total_en_espera: count ?? 0,
      entries: data ?? [],
    });
  } catch (err) {
    console.error('[waitlist/slot] Error inesperado:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
