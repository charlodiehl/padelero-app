import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generateMexicanoRound } from '@/lib/americano';

/**
 * POST /api/torneos/[id]/next-mexicano-round
 *
 * Genera la siguiente ronda Mexicano basándose en los standings actuales.
 *
 * Lógica:
 *  1. Verifica que el torneo sea Mexicano y esté en curso
 *  2. Verifica que la ronda anterior esté completada
 *  3. Lee standings ordenados por posición
 *  4. Genera la siguiente ronda: 1°+2° vs 3°+4°, 5°+6° vs 7°+8°, etc.
 *  5. Inserta los nuevos partidos en americano_rounds
 */
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  // 1. Validar torneo
  const { data: tournament, error: tErr } = await supabaseAdmin
    .from('tournaments')
    .select('id, status, format')
    .eq('id', id)
    .single();

  if (tErr || !tournament) {
    return NextResponse.json({ error: 'Torneo no encontrado' }, { status: 404 });
  }

  if (tournament.format !== 'mexicano') {
    return NextResponse.json(
      { error: 'Este endpoint solo aplica a torneos en formato Mexicano' },
      { status: 422 }
    );
  }

  if (tournament.status !== 'in_progress') {
    return NextResponse.json({ error: 'El torneo no está en curso' }, { status: 409 });
  }

  // 2. Obtener la última ronda generada
  const { data: lastRounds } = await supabaseAdmin
    .from('americano_rounds')
    .select('ronda_numero, estado')
    .eq('tournament_id', id)
    .order('ronda_numero', { ascending: false })
    .limit(1);

  const lastRondaNum = lastRounds?.[0]?.ronda_numero ?? 0;
  const lastRondaEstado = lastRounds?.[0]?.estado;

  // Verificar que la ronda anterior esté completada
  if (lastRondaNum > 0) {
    const { count: pendingInLast } = await supabaseAdmin
      .from('americano_rounds')
      .select('id', { count: 'exact', head: true })
      .eq('tournament_id', id)
      .eq('ronda_numero', lastRondaNum)
      .eq('estado', 'pending');

    if (pendingInLast && pendingInLast > 0) {
      return NextResponse.json(
        { error: `La ronda ${lastRondaNum} aún tiene partidos pendientes. Completá todos los resultados primero.` },
        { status: 422 }
      );
    }
  }

  const nextRondaNum = lastRondaNum + 1;

  // 3. Leer standings ordenados por posición actual
  const { data: standings, error: sErr } = await supabaseAdmin
    .from('americano_standings')
    .select('player_id, puntos, games_won, posicion')
    .eq('tournament_id', id)
    .order('puntos', { ascending: false })
    .order('games_won', { ascending: false });

  if (sErr || !standings || standings.length < 4) {
    return NextResponse.json({ error: 'No hay standings disponibles' }, { status: 422 });
  }

  const playerIds = standings.map((s: { player_id: string }) => s.player_id);

  // 4. Generar la siguiente ronda Mexicano
  const matches = generateMexicanoRound(playerIds, nextRondaNum);

  const roundsToInsert = matches.map((match) => ({
    tournament_id: id,
    ronda_numero: nextRondaNum,
    player1_id: match.pairA[0],
    player2_id: match.pairA[1],
    player3_id: match.pairB[0],
    player4_id: match.pairB[1],
    estado: 'pending',
  }));

  const { data: inserted, error: insertErr } = await supabaseAdmin
    .from('americano_rounds')
    .insert(roundsToInsert)
    .select();

  if (insertErr) {
    return NextResponse.json(
      { error: 'Error al generar la siguiente ronda', detail: insertErr.message },
      { status: 500 }
    );
  }

  // 5. Enriquecer con nombres para la respuesta
  const { data: participants } = await supabaseAdmin
    .from('tournament_participants')
    .select('id, name')
    .eq('tournament_id', id);

  const idToName: Record<string, string> = {};
  (participants ?? []).forEach((p: { id: string; name: string }) => {
    idToName[p.id] = p.name;
  });

  const enriched = (inserted ?? []).map((r) => ({
    ...r,
    player1_name: idToName[r.player1_id],
    player2_name: idToName[r.player2_id],
    player3_name: idToName[r.player3_id],
    player4_name: idToName[r.player4_id],
  }));

  return NextResponse.json({
    message: `Ronda ${nextRondaNum} generada con ${enriched.length} partidos`,
    ronda_numero: nextRondaNum,
    rounds: enriched,
  });
}
