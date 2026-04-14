import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { calcPuntosPartido } from '@/lib/americano';

/**
 * POST /api/torneos/[id]/rounds/[roundId]/score
 *
 * Carga el resultado de una ronda Americano/Mexicano.
 * Body: { score_a: number, score_b: number }
 *
 * Actualiza:
 *  1. americano_rounds: score_a, score_b, estado = 'completed'
 *  2. americano_standings: puntos, partidos_jugados, games_won, games_lost para los 4 jugadores
 *  3. Si es la última ronda, marca el torneo como 'completed'
 */
export async function POST(
  request: Request,
  { params }: { params: { id: string; roundId: string } }
) {
  const { id, roundId } = params;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.score_a !== 'number' || typeof body.score_b !== 'number') {
    return NextResponse.json(
      { error: 'Body inválido. Se requiere { score_a: number, score_b: number }' },
      { status: 400 }
    );
  }

  const { score_a, score_b } = body as { score_a: number; score_b: number };

  if (score_a < 0 || score_b < 0) {
    return NextResponse.json({ error: 'Los puntajes no pueden ser negativos' }, { status: 422 });
  }

  // 1. Fetch the round
  const { data: round, error: rErr } = await supabaseAdmin
    .from('americano_rounds')
    .select('*')
    .eq('id', roundId)
    .eq('tournament_id', id)
    .single();

  if (rErr || !round) {
    return NextResponse.json({ error: 'Ronda no encontrada' }, { status: 404 });
  }

  if (round.estado === 'completed') {
    return NextResponse.json({ error: 'Esta ronda ya fue completada' }, { status: 409 });
  }

  // 2. Verificar torneo activo
  const { data: tournament } = await supabaseAdmin
    .from('tournaments')
    .select('id, status, format')
    .eq('id', id)
    .single();

  if (!tournament || tournament.status !== 'in_progress') {
    return NextResponse.json({ error: 'El torneo no está en curso' }, { status: 409 });
  }

  // 3. Actualizar la ronda
  const { error: updateRoundErr } = await supabaseAdmin
    .from('americano_rounds')
    .update({ score_a, score_b, estado: 'completed', updated_at: new Date().toISOString() })
    .eq('id', roundId);

  if (updateRoundErr) {
    return NextResponse.json({ error: 'Error al guardar el resultado' }, { status: 500 });
  }

  // 4. Calcular puntos y actualizar standings para los 4 jugadores
  const { puntosA, puntosB } = calcPuntosPartido(score_a, score_b);
  const pairAIds = [round.player1_id, round.player2_id];
  const pairBIds = [round.player3_id, round.player4_id];

  async function updateStanding(
    playerId: string,
    puntos: number,
    gamesWon: number,
    gamesLost: number
  ) {
    // Fetch current standing
    const { data: standing } = await supabaseAdmin
      .from('americano_standings')
      .select('*')
      .eq('tournament_id', id)
      .eq('player_id', playerId)
      .single();

    if (!standing) return;

    await supabaseAdmin
      .from('americano_standings')
      .update({
        puntos: standing.puntos + puntos,
        partidos_jugados: standing.partidos_jugados + 1,
        games_won: standing.games_won + gamesWon,
        games_lost: standing.games_lost + gamesLost,
        updated_at: new Date().toISOString(),
      })
      .eq('tournament_id', id)
      .eq('player_id', playerId);
  }

  await Promise.all([
    updateStanding(pairAIds[0], puntosA, score_a, score_b),
    updateStanding(pairAIds[1], puntosA, score_a, score_b),
    updateStanding(pairBIds[0], puntosB, score_b, score_a),
    updateStanding(pairBIds[1], puntosB, score_b, score_a),
  ]);

  // 5. Verificar si el torneo terminó (todas las rondas completadas)
  const { count: pending } = await supabaseAdmin
    .from('americano_rounds')
    .select('id', { count: 'exact', head: true })
    .eq('tournament_id', id)
    .eq('estado', 'pending');

  if (pending === 0) {
    await supabaseAdmin
      .from('tournaments')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', id);
  }

  // 6. Recalcular posiciones en standings
  const { data: allStandings } = await supabaseAdmin
    .from('americano_standings')
    .select('id, puntos, games_won')
    .eq('tournament_id', id)
    .order('puntos', { ascending: false })
    .order('games_won', { ascending: false });

  if (allStandings) {
    await Promise.all(
      allStandings.map((s: { id: string; puntos: number; games_won: number }, idx: number) =>
        supabaseAdmin
          .from('americano_standings')
          .update({ posicion: idx + 1 })
          .eq('id', s.id)
      )
    );
  }

  return NextResponse.json({
    message: 'Resultado cargado correctamente',
    score_a,
    score_b,
    tournament_completed: pending === 0,
  });
}
