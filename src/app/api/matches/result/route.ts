/**
 * POST /api/matches/result
 *
 * Registra el resultado de un partido y actualiza los ratings ELO de ambos jugadores.
 *
 * Body:
 * {
 *   clubId: string,
 *   winnerUserId: string,
 *   loserUserId: string,
 *   category?: '1ra' | '2da' | '3ra' | 'libre',
 *   tournamentMatchId?: string  // opcional, si viene de un torneo
 * }
 *
 * Feature: PAD-35 — Sistema de ranking ELO
 */

import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { calculateElo, ELO_INITIAL } from '@/lib/elo';

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

const VALID_CATEGORIES = ['1ra', '2da', '3ra', 'libre'] as const;
type Category = typeof VALID_CATEGORIES[number];

export async function POST(req: NextRequest) {
  let body: {
    clubId: string;
    winnerUserId: string;
    loserUserId: string;
    category?: string;
    tournamentMatchId?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 });
  }

  const { clubId, winnerUserId, loserUserId, category = 'libre', tournamentMatchId } = body;

  if (!clubId || !winnerUserId || !loserUserId) {
    return NextResponse.json(
      { error: 'clubId, winnerUserId y loserUserId son requeridos' },
      { status: 400 }
    );
  }

  if (winnerUserId === loserUserId) {
    return NextResponse.json(
      { error: 'El ganador y el perdedor no pueden ser el mismo jugador' },
      { status: 400 }
    );
  }

  if (!VALID_CATEGORIES.includes(category as Category)) {
    return NextResponse.json(
      { error: 'Categoría inválida. Usar: 1ra, 2da, 3ra, libre' },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  // Obtener o crear ratings de ambos jugadores
  const [winnerResult, loserResult] = await Promise.all([
    supabase
      .from('player_ratings')
      .select('id, elo_rating, games_played, wins, losses')
      .eq('user_id', winnerUserId)
      .eq('club_id', clubId)
      .single(),
    supabase
      .from('player_ratings')
      .select('id, elo_rating, games_played, wins, losses')
      .eq('user_id', loserUserId)
      .eq('club_id', clubId)
      .single(),
  ]);

  // Si no existe un rating, usar valores iniciales
  const winnerRating = winnerResult.data ?? {
    id: null,
    elo_rating: ELO_INITIAL,
    games_played: 0,
    wins: 0,
    losses: 0,
  };
  const loserRating = loserResult.data ?? {
    id: null,
    elo_rating: ELO_INITIAL,
    games_played: 0,
    wins: 0,
    losses: 0,
  };

  // Calcular nuevos ELOs
  const { newRatingWinner, newRatingLoser, eloChange } = calculateElo(
    { rating: winnerRating.elo_rating, gamesPlayed: winnerRating.games_played },
    { rating: loserRating.elo_rating, gamesPlayed: loserRating.games_played }
  );

  // Upsert ratings (con transacción manual — Supabase no tiene BEGIN/COMMIT en anon client)
  const [upsertWinner, upsertLoser] = await Promise.all([
    supabase
      .from('player_ratings')
      .upsert(
        {
          user_id: winnerUserId,
          club_id: clubId,
          elo_rating: newRatingWinner,
          games_played: winnerRating.games_played + 1,
          wins: winnerRating.wins + 1,
          losses: winnerRating.losses,
          category: category as Category,
        },
        { onConflict: 'user_id,club_id' }
      )
      .select('id')
      .single(),
    supabase
      .from('player_ratings')
      .upsert(
        {
          user_id: loserUserId,
          club_id: clubId,
          elo_rating: newRatingLoser,
          games_played: loserRating.games_played + 1,
          wins: loserRating.wins,
          losses: loserRating.losses + 1,
          category: category as Category,
        },
        { onConflict: 'user_id,club_id' }
      )
      .select('id')
      .single(),
  ]);

  if (upsertWinner.error || upsertLoser.error) {
    console.error('[match-result] Error updating ratings:', upsertWinner.error, upsertLoser.error);
    return NextResponse.json({ error: 'Error al actualizar ratings' }, { status: 500 });
  }

  // Insertar registro histórico
  const { error: historyError } = await supabase.from('match_results').insert({
    club_id: clubId,
    player_winner_id: winnerUserId,
    player_loser_id: loserUserId,
    winner_elo_before: winnerRating.elo_rating,
    loser_elo_before: loserRating.elo_rating,
    winner_elo_after: newRatingWinner,
    loser_elo_after: newRatingLoser,
    elo_change: eloChange,
    category: category as Category,
    tournament_match_id: tournamentMatchId ?? null,
  });

  if (historyError) {
    console.error('[match-result] Error inserting history:', historyError);
    // No es fatal — el rating ya se actualizó, solo falla el historial
  }

  return NextResponse.json({
    success: true,
    winner: {
      userId: winnerUserId,
      eloBefore: winnerRating.elo_rating,
      eloAfter: newRatingWinner,
      eloChange: +eloChange,
    },
    loser: {
      userId: loserUserId,
      eloBefore: loserRating.elo_rating,
      eloAfter: newRatingLoser,
      eloChange: -eloChange,
    },
  });
}
