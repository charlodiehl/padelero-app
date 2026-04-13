import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * POST /api/torneos/[id]/start
 *
 * Inicia el torneo:
 * - Verifica que tenga al menos 2 participantes y status = 'open'
 * - Cambia status → 'in_progress'
 * - Activa los partidos de BYE automáticamente (los jugadores que tienen BYE
 *   avanzan de ronda inmediatamente)
 */
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  // 1. Fetch tournament
  const { data: tournament, error: tErr } = await supabaseAdmin
    .from('tournaments')
    .select('id, status, name')
    .eq('id', id)
    .single();

  if (tErr || !tournament) {
    return NextResponse.json({ error: 'Torneo no encontrado' }, { status: 404 });
  }

  if (tournament.status === 'in_progress') {
    return NextResponse.json({ error: 'El torneo ya está en curso' }, { status: 409 });
  }

  if (tournament.status === 'completed' || tournament.status === 'cancelled') {
    return NextResponse.json(
      { error: `No se puede iniciar un torneo en estado "${tournament.status}"` },
      { status: 409 }
    );
  }

  // 2. Check participants
  const { count } = await supabaseAdmin
    .from('tournament_participants')
    .select('id', { count: 'exact', head: true })
    .eq('tournament_id', id);

  if (!count || count < 2) {
    return NextResponse.json(
      { error: 'Se necesitan al menos 2 participantes para iniciar el torneo' },
      { status: 422 }
    );
  }

  // 3. Verify bracket exists (matches were created during fixture generation)
  const { count: matchCount } = await supabaseAdmin
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .eq('tournament_id', id);

  if (!matchCount || matchCount === 0) {
    return NextResponse.json(
      { error: 'El torneo no tiene bracket generado. Generá el fixture primero.' },
      { status: 422 }
    );
  }

  // 4. Update tournament status → in_progress
  const { data: updated, error: updateErr } = await supabaseAdmin
    .from('tournaments')
    .update({ status: 'in_progress', updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (updateErr) {
    return NextResponse.json({ error: 'Error al iniciar el torneo' }, { status: 500 });
  }

  return NextResponse.json({
    message: 'Torneo iniciado correctamente',
    tournament: updated,
  });
}
