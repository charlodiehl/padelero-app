import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { calculateElo, ELO_INITIAL } from '@/lib/elo';

interface ResultBody {
  winner_id: string;
  score?: string;
}

/**
 * POST /api/torneos/[id]/matches/[matchId]/result
 *
 * Registra el resultado de un partido:
 * 1. Valida que el partido exista y esté pendiente
 * 2. Marca el partido como completado con winner + score + played_at
 * 3. Avanza al ganador al siguiente partido (next_match_id)
 * 4. Si el ganador tiene user_id, actualiza ELO en player_ratings
 * 5. Si era el último partido del bracket, marca el torneo como completado
 */
export async function POST(
  request: Request,
  { params }: { params: { id: string; matchId: string } }
) {
  const { id: tournamentId, matchId } = params;

  let body: ResultBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 });
  }

  const { winner_id, score } = body;
  if (!winner_id) {
    return NextResponse.json({ error: 'winner_id es requerido' }, { status: 400 });
  }

  // 1. Fetch match
  const { data: match, error: mErr } = await supabaseAdmin
    .from('matches')
    .select('*')
    .eq('id', matchId)
    .eq('tournament_id', tournamentId)
    .single();

  if (mErr || !match) {
    return NextResponse.json({ error: 'Partido no encontrado' }, { status: 404 });
  }

  if (match.status === 'completed') {
    return NextResponse.json({ error: 'Este partido ya fue registrado' }, { status: 409 });
  }

  if (match.status === 'bye') {
    return NextResponse.json({ error: 'Los partidos BYE no necesitan resultado' }, { status: 409 });
  }

  // Validate winner is one of the players
  if (winner_id !== match.player1_id && winner_id !== match.player2_id) {
    return NextResponse.json(
      { error: 'El winner_id debe ser player1_id o player2_id del partido' },
      { status: 400 }
    );
  }

  const loserId = winner_id === match.player1_id ? match.player2_id : match.player1_id;

  // 2. Update match as completed
  const { error: matchUpdateErr } = await supabaseAdmin
    .from('matches')
    .update({
      winner_id,
      score: score ?? null,
      status: 'completed',
      played_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', matchId);

  if (matchUpdateErr) {
    return NextResponse.json({ error: 'Error al guardar el resultado' }, { status: 500 });
  }

  // 3. Mark loser as eliminated in tournament_participants
  if (loserId) {
    await supabaseAdmin
      .from('tournament_participants')
      .update({ eliminated_at: new Date().toISOString() })
      .eq('id', loserId)
      .eq('tournament_id', tournamentId);
  }

  // 4. Advance winner to next match if exists
  if (match.next_match_id) {
    // Find which slot is free in the next match
    const { data: nextMatch } = await supabaseAdmin
      .from('matches')
      .select('player1_id, player2_id')
      .eq('id', match.next_match_id)
      .single();

    if (nextMatch) {
      const slot = nextMatch.player1_id === null ? 'player1_id' : 'player2_id';
      await supabaseAdmin
        .from('matches')
        .update({ [slot]: winner_id })
        .eq('id', match.next_match_id);
    }
  }

  // 5. ELO update (only if both participants have user_id)
  let eloUpdate: { winner: number; loser: number; change: number } | null = null;

  const { data: participants } = await supabaseAdmin
    .from('tournament_participants')
    .select('id, user_id')
    .in('id', [winner_id, loserId ?? ''])
    .eq('tournament_id', tournamentId);

  interface ParticipantRow { id: string; user_id: string | null }
  interface RatingRow { user_id: string; rating: number; games_played: number }

  const winnerParticipant = (participants as ParticipantRow[])?.find((p) => p.id === winner_id);
  const loserParticipant = (participants as ParticipantRow[])?.find((p) => p.id === loserId);

  if (winnerParticipant?.user_id && loserParticipant?.user_id) {
    // Fetch current ratings
    const { data: ratings } = await supabaseAdmin
      .from('player_ratings')
      .select('user_id, rating, games_played')
      .in('user_id', [winnerParticipant.user_id, loserParticipant.user_id]);

    const winnerRating = (ratings as RatingRow[])?.find((r) => r.user_id === winnerParticipant.user_id);
    const loserRating = (ratings as RatingRow[])?.find((r) => r.user_id === loserParticipant.user_id);

    const result = calculateElo(
      {
        rating: winnerRating?.rating ?? ELO_INITIAL,
        gamesPlayed: winnerRating?.games_played ?? 0,
      },
      {
        rating: loserRating?.rating ?? ELO_INITIAL,
        gamesPlayed: loserRating?.games_played ?? 0,
      }
    );

    eloUpdate = {
      winner: result.newRatingWinner,
      loser: result.newRatingLoser,
      change: result.eloChange,
    };

    // Upsert ratings
    await Promise.all([
      supabaseAdmin.from('player_ratings').upsert({
        user_id: winnerParticipant.user_id,
        rating: result.newRatingWinner,
        games_played: (winnerRating?.games_played ?? 0) + 1,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' }),
      supabaseAdmin.from('player_ratings').upsert({
        user_id: loserParticipant.user_id,
        rating: result.newRatingLoser,
        games_played: (loserRating?.games_played ?? 0) + 1,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' }),
    ]);
  }

  // 6. Check if tournament is complete (no more pending matches)
  const { count: pendingCount } = await supabaseAdmin
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .eq('tournament_id', tournamentId)
    .eq('status', 'pending');

  if (pendingCount === 0) {
    await supabaseAdmin
      .from('tournaments')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', tournamentId);
  }

  return NextResponse.json({
    message: 'Resultado registrado',
    winner_id,
    loser_id: loserId,
    elo: eloUpdate,
    tournament_completed: pendingCount === 0,
  });
}
