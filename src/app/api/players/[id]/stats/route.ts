/**
 * GET /api/players/:id/stats
 *
 * Resumen general de estadísticas del jugador.
 * Incluye: win rate (general, 30d, 90d), racha actual, ELO actual, rankings.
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

export interface PlayerStatsResponse {
  userId: string;
  // Resumen general
  totalGames: number;
  wins: number;
  losses: number;
  winrate: number;
  // Últimos 30 días
  gamesLast30: number;
  winsLast30: number;
  winrateLast30: number;
  // Últimos 90 días
  gamesLast90: number;
  winsLast90: number;
  winrateLast90: number;
  // Racha actual
  streakType: 'win' | 'loss' | null;
  streakCount: number;
  // ELO actual (mejor rating entre clubes)
  currentElo: number;
  category: string;
  // Rankings
  rankingGlobal: number | null;
  rankingClub: number | null;
  topClubId: string | null;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: userId } = params;

  if (!userId || userId.length < 10) {
    return NextResponse.json({ error: 'ID de jugador inválido' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  // Verificar que el usuario existe
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (userError || !user) {
    return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 });
  }

  // Obtener stats agregadas desde la view
  const { data: statsData, error: statsError } = await supabase
    .from('player_stats_summary')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (statsError) {
    console.error('[players/stats] Error obteniendo stats:', statsError);
    return NextResponse.json({ error: 'Error al obtener estadísticas' }, { status: 500 });
  }

  // Obtener ELO actual (mejor rating entre todos los clubes)
  const { data: ratingData } = await supabase
    .from('player_ratings')
    .select('club_id, elo_rating, category')
    .eq('user_id', userId)
    .order('elo_rating', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Ranking global (posición del jugador por ELO máximo)
  let rankingGlobal: number | null = null;
  if (ratingData) {
    const { count } = await supabase
      .from('player_ratings')
      .select('*', { count: 'exact', head: true })
      .gt('elo_rating', ratingData.elo_rating);
    rankingGlobal = (count ?? 0) + 1;
  }

  // Ranking en el club principal
  let rankingClub: number | null = null;
  if (ratingData?.club_id) {
    const { count: clubCount } = await supabase
      .from('player_ratings')
      .select('*', { count: 'exact', head: true })
      .eq('club_id', ratingData.club_id)
      .gt('elo_rating', ratingData.elo_rating);
    rankingClub = (clubCount ?? 0) + 1;
  }

  const response: PlayerStatsResponse = {
    userId,
    totalGames: statsData?.total_games ?? 0,
    wins: statsData?.wins ?? 0,
    losses: statsData?.losses ?? 0,
    winrate: statsData?.winrate ?? 0,
    gamesLast30: statsData?.games_last_30 ?? 0,
    winsLast30: statsData?.wins_last_30 ?? 0,
    winrateLast30: statsData?.winrate_last_30 ?? 0,
    gamesLast90: statsData?.games_last_90 ?? 0,
    winsLast90: statsData?.wins_last_90 ?? 0,
    winrateLast90: statsData?.winrate_last_90 ?? 0,
    streakType: (statsData?.streak_type as 'win' | 'loss') ?? null,
    streakCount: statsData?.streak_count ?? 0,
    currentElo: ratingData?.elo_rating ?? 1200,
    category: ratingData?.category ?? 'libre',
    rankingGlobal,
    rankingClub,
    topClubId: ratingData?.club_id ?? null,
  };

  return NextResponse.json(response);
}
