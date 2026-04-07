/**
 * GET /api/jugadores/:username
 *
 * Retorna el perfil público de un jugador por su username (prefijo del email).
 * Incluye: stats ELO, historial de partidos, evolución de rating (últimos 30 días).
 *
 * Feature: PAD-39 — Perfil público de jugador
 */

import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export interface PlayerMatch {
  id: string;
  result: 'win' | 'loss';
  eloBefore: number;
  eloAfter: number;
  eloChange: number;
  category: string;
  clubId: string;
  date: string;
  opponentId: string;
}

export interface EloDataPoint {
  elo: number;
  date: string;
}

export interface PlayerProfile {
  userId: string;
  username: string;
  email: string;
  bestRating: number;
  category: string;
  stats: {
    gamesPlayed: number;
    wins: number;
    losses: number;
    winrate: number;
  };
  clubs: Array<{
    clubId: string;
    eloRating: number;
    gamesPlayed: number;
    wins: number;
    losses: number;
    category: string;
  }>;
  recentMatches: PlayerMatch[];
  eloHistory: EloDataPoint[];
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { username: string } }
) {
  const { username } = params;

  if (!username || username.length < 2 || username.length > 64) {
    return NextResponse.json({ error: 'Username inválido' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  // Buscar usuario por prefijo de email
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('id, email')
    .ilike('email', `${username}@%`)
    .limit(1)
    .maybeSingle();

  if (userError) {
    console.error('[jugadores] Error buscando usuario:', userError);
    return NextResponse.json({ error: 'Error al buscar jugador' }, { status: 500 });
  }

  if (!userData) {
    return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 });
  }

  const userId = userData.id;

  // Obtener ratings por club
  const { data: ratingsData, error: ratingsError } = await supabase
    .from('player_ratings')
    .select('club_id, elo_rating, games_played, wins, losses, category, updated_at')
    .eq('user_id', userId)
    .order('elo_rating', { ascending: false });

  if (ratingsError) {
    console.error('[jugadores] Error obteniendo ratings:', ratingsError);
    return NextResponse.json({ error: 'Error al obtener ratings' }, { status: 500 });
  }

  // Agregado global
  const totalGames = (ratingsData ?? []).reduce((acc, r) => acc + r.games_played, 0);
  const totalWins = (ratingsData ?? []).reduce((acc, r) => acc + r.wins, 0);
  const totalLosses = (ratingsData ?? []).reduce((acc, r) => acc + r.losses, 0);
  const topRating = ratingsData?.[0] ?? null;

  // Últimos 10 partidos (ganados + perdidos, luego ordenamos)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [wonResult, lostResult] = await Promise.all([
    supabase
      .from('match_results')
      .select('id, club_id, player_loser_id, winner_elo_before, winner_elo_after, elo_change, category, created_at')
      .eq('player_winner_id', userId)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('match_results')
      .select('id, club_id, player_winner_id, loser_elo_before, loser_elo_after, elo_change, category, created_at')
      .eq('player_loser_id', userId)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  const recentMatches: PlayerMatch[] = [
    ...(wonResult.data ?? []).map((m) => ({
      id: m.id,
      result: 'win' as const,
      eloBefore: m.winner_elo_before,
      eloAfter: m.winner_elo_after,
      eloChange: m.elo_change,
      category: m.category,
      clubId: m.club_id,
      date: m.created_at,
      opponentId: m.player_loser_id,
    })),
    ...(lostResult.data ?? []).map((m) => ({
      id: m.id,
      result: 'loss' as const,
      eloBefore: m.loser_elo_before,
      eloAfter: m.loser_elo_after,
      eloChange: -m.elo_change,
      category: m.category,
      clubId: m.club_id,
      date: m.created_at,
      opponentId: m.player_winner_id,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  // Evolución ELO últimos 30 días
  const [histWon, histLost] = await Promise.all([
    supabase
      .from('match_results')
      .select('winner_elo_after, created_at')
      .eq('player_winner_id', userId)
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: true }),
    supabase
      .from('match_results')
      .select('loser_elo_after, created_at')
      .eq('player_loser_id', userId)
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: true }),
  ]);

  const eloHistory: EloDataPoint[] = [
    ...(histWon.data ?? []).map((h) => ({ elo: h.winner_elo_after, date: h.created_at })),
    ...(histLost.data ?? []).map((h) => ({ elo: h.loser_elo_after, date: h.created_at })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const profile: PlayerProfile = {
    userId,
    username,
    email: userData.email,
    bestRating: topRating?.elo_rating ?? 1200,
    category: topRating?.category ?? 'libre',
    stats: {
      gamesPlayed: totalGames,
      wins: totalWins,
      losses: totalLosses,
      winrate: totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0,
    },
    clubs: (ratingsData ?? []).map((r) => ({
      clubId: r.club_id,
      eloRating: r.elo_rating,
      gamesPlayed: r.games_played,
      wins: r.wins,
      losses: r.losses,
      category: r.category,
    })),
    recentMatches,
    eloHistory,
  };

  return NextResponse.json(profile);
}
