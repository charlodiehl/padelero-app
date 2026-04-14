import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generateAmericanoSchedule } from '@/lib/americano';

/**
 * POST /api/torneos/[id]/start-americano
 *
 * Inicia un torneo en formato Americano o Mexicano:
 *  1. Valida estado y formato del torneo
 *  2. Carga los participantes
 *  3. Genera todas las rondas (Americano) o solo la primera (Mexicano)
 *  4. Inicializa los standings en cero
 *  5. Cambia status → in_progress
 */
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  // 1. Fetch tournament
  const { data: tournament, error: tErr } = await supabaseAdmin
    .from('tournaments')
    .select('id, status, format, name')
    .eq('id', id)
    .single();

  if (tErr || !tournament) {
    return NextResponse.json({ error: 'Torneo no encontrado' }, { status: 404 });
  }

  if (!['americano', 'mexicano'].includes(tournament.format)) {
    return NextResponse.json(
      { error: 'Este endpoint solo aplica a torneos Americano o Mexicano' },
      { status: 422 }
    );
  }

  if (tournament.status === 'in_progress') {
    return NextResponse.json({ error: 'El torneo ya está en curso' }, { status: 409 });
  }

  if (['completed', 'cancelled'].includes(tournament.status)) {
    return NextResponse.json(
      { error: `No se puede iniciar un torneo en estado "${tournament.status}"` },
      { status: 409 }
    );
  }

  // 2. Fetch participants
  const { data: participants, error: pErr } = await supabaseAdmin
    .from('tournament_participants')
    .select('id, name, seed')
    .eq('tournament_id', id)
    .order('seed', { ascending: true });

  if (pErr || !participants || participants.length < 4) {
    return NextResponse.json(
      { error: 'Se necesitan al menos 4 participantes para iniciar un torneo Americano' },
      { status: 422 }
    );
  }

  if (participants.length % 4 !== 0) {
    return NextResponse.json(
      {
        error: `Americano/Mexicano requiere un número múltiplo de 4 jugadores. Tenés ${participants.length}.`,
      },
      { status: 422 }
    );
  }

  // 3. Limpiar rondas previas si existieran (re-start)
  await supabaseAdmin.from('americano_rounds').delete().eq('tournament_id', id);
  await supabaseAdmin.from('americano_standings').delete().eq('tournament_id', id);

  const n = participants.length;
  const playerIds = participants.map((p) => p.id);

  // 4. Generar rondas
  const schedule = generateAmericanoSchedule(n);
  const roundsToInsert = [];

  if (tournament.format === 'americano') {
    // Americano: insertar TODAS las rondas ya generadas
    for (const round of schedule) {
      for (const match of round.matches) {
        roundsToInsert.push({
          tournament_id: id,
          ronda_numero: round.ronda_numero,
          player1_id: playerIds[match.pairA[0]],
          player2_id: playerIds[match.pairA[1]],
          player3_id: playerIds[match.pairB[0]],
          player4_id: playerIds[match.pairB[1]],
          estado: 'pending',
        });
      }
    }
  } else {
    // Mexicano: insertar solo la primera ronda (igual que Americano para R1)
    const firstRound = schedule[0];
    for (const match of firstRound.matches) {
      roundsToInsert.push({
        tournament_id: id,
        ronda_numero: 1,
        player1_id: playerIds[match.pairA[0]],
        player2_id: playerIds[match.pairA[1]],
        player3_id: playerIds[match.pairB[0]],
        player4_id: playerIds[match.pairB[1]],
        estado: 'pending',
      });
    }
  }

  const { error: insertRoundsErr } = await supabaseAdmin
    .from('americano_rounds')
    .insert(roundsToInsert);

  if (insertRoundsErr) {
    return NextResponse.json(
      { error: 'Error al generar las rondas', detail: insertRoundsErr.message },
      { status: 500 }
    );
  }

  // 5. Inicializar standings en cero para cada jugador
  const standingsToInsert = playerIds.map((pid) => ({
    tournament_id: id,
    player_id: pid,
    puntos: 0,
    partidos_jugados: 0,
    games_won: 0,
    games_lost: 0,
    posicion: null,
  }));

  const { error: insertStandingsErr } = await supabaseAdmin
    .from('americano_standings')
    .insert(standingsToInsert);

  if (insertStandingsErr) {
    return NextResponse.json(
      { error: 'Error al inicializar standings', detail: insertStandingsErr.message },
      { status: 500 }
    );
  }

  // 6. Marcar torneo como in_progress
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
    message: `Torneo ${tournament.format} iniciado con ${n} jugadores y ${roundsToInsert.length} partidos generados`,
    tournament: updated,
    rounds_created: roundsToInsert.length,
  });
}
