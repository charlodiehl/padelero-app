/**
 * GET /api/players/:id/stats/h2h/:rivalId
 *
 * Head-to-head histórico entre dos jugadores.
 *
 * Feature: PAD-212 — Estadísticas Avanzadas del Jugador (F30)
 */

import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export interface H2HResponse {
  playerId: string;
  rivalId: string;
  playerWins: number;
  rivalWins: number;
  totalGames: number;
  playerWinrate: number;
  lastMatchAt: string | null;
  lastMatchResult: 'win' | 'loss' | null;
  recentMatches: Array<{
    id: string;
    result: 'win' | 'loss';
    eloChange: number;
    playedAt: string;
  }>;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string; rivalId: string } }
) {
  const { id: playerId, rivalId } = params;

  if (!playerId || !rivalId) {
    return NextResponse.json({ error: 'IDs inválidos' }, { status: 400 });
  }

  if (playerId === rivalId) {
    return NextResponse.json({ error: 'No podés compararte con vos mismo' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  // Partidos donde el jugador ganó contra el rival
  const { data: wonMatches, error: wonError } = await supabase
    .from('match_results')
    .select('id, elo_change, played_at')
    .eq('player_winner_id', playerId)
    .eq('player_loser_id', rivalId)
    .order('played_at', { ascending: false });

  // Partidos donde el jugador perdió contra el rival
  const { data: lostMatches, error: lostError } = await supabase
    .from('match_results')
    .select('id, elo_change, played_at')
    .eq('player_winner_id', rivalId)
    .eq('player_loser_id', playerId)
    .order('played_at', { ascending: false });

  if (wonError || lostError) {
    console.error('[h2h] Error:', wonError ?? lostError);
    return NextResponse.json({ error: 'Error al obtener head-to-head' }, { status: 500 });
  }

  const playerWins = wonMatches?.length ?? 0;
  const rivalWins = lostMatches?.length ?? 0;
  const totalGames = playerWins + rivalWins;

  // Armar historial reciente (últimos 10 partidos H2H)
  const allMatches = [
    ...(wonMatches ?? []).map((m) => ({
      id: m.id,
      result: 'win' as const,
      eloChange: m.elo_change,
      playedAt: m.played_at,
    })),
    ...(lostMatches ?? []).map((m) => ({
      id: m.id,
      result: 'loss' as const,
      eloChange: -m.elo_change,
      playedAt: m.played_at,
    })),
  ].sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());

  const lastMatch = allMatches[0] ?? null;

  const response: H2HResponse = {
    playerId,
    rivalId,
    playerWins,
    rivalWins,
    totalGames,
    playerWinrate: totalGames > 0 ? Math.round((playerWins / totalGames) * 100) : 0,
    lastMatchAt: lastMatch?.playedAt ?? null,
    lastMatchResult: lastMatch?.result ?? null,
    recentMatches: allMatches.slice(0, 10),
  };

  return NextResponse.json(response);
}
