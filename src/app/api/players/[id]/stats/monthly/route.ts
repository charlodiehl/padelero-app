/**
 * GET /api/players/:id/stats/monthly
 *
 * Evolución mensual del jugador: ELO, partidos y winrate (últimos 12 meses).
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

export interface MonthlyDataPoint {
  month: string;       // formato "YYYY-MM"
  label: string;       // formato "Abr 2026"
  avgElo: number;
  maxElo: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winrate: number;
}

export interface MonthlyStatsResponse {
  userId: string;
  months: MonthlyDataPoint[];
  eloTrend: 'up' | 'down' | 'flat';
  eloChange12m: number;
}

const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
                     'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: userId } = params;

  if (!userId) {
    return NextResponse.json({ error: 'ID de jugador inválido' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  // Obtener evolución mensual de ELO (from view)
  const { data: monthlyData, error } = await supabase
    .from('player_monthly_elo')
    .select('month, avg_elo, max_elo, games_played')
    .eq('user_id', userId)
    .order('month', { ascending: true });

  if (error) {
    console.error('[monthly] Error:', error);
    return NextResponse.json({ error: 'Error al obtener evolución mensual' }, { status: 500 });
  }

  // Computar wins/losses por mes directamente desde match_results
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  const [wonRes, lostRes] = await Promise.all([
    supabase
      .from('match_results')
      .select('played_at')
      .eq('player_winner_id', userId)
      .gte('played_at', twelveMonthsAgo.toISOString()),
    supabase
      .from('match_results')
      .select('played_at')
      .eq('player_loser_id', userId)
      .gte('played_at', twelveMonthsAgo.toISOString()),
  ]);

  // Agrupar wins/losses por mes
  const winsPerMonth = new Map<string, number>();
  const lossesPerMonth = new Map<string, number>();

  for (const m of wonRes.data ?? []) {
    const key = m.played_at.slice(0, 7); // "YYYY-MM"
    winsPerMonth.set(key, (winsPerMonth.get(key) ?? 0) + 1);
  }
  for (const m of lostRes.data ?? []) {
    const key = m.played_at.slice(0, 7);
    lossesPerMonth.set(key, (lossesPerMonth.get(key) ?? 0) + 1);
  }

  const months: MonthlyDataPoint[] = (monthlyData ?? []).map((row) => {
    const monthKey = new Date(row.month).toISOString().slice(0, 7);
    const wins = winsPerMonth.get(monthKey) ?? 0;
    const losses = lossesPerMonth.get(monthKey) ?? 0;
    const total = wins + losses;
    const date = new Date(row.month);
    return {
      month: monthKey,
      label: `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`,
      avgElo: Math.round(row.avg_elo ?? 1200),
      maxElo: row.max_elo ?? 1200,
      gamesPlayed: total || (row.games_played ?? 0),
      wins,
      losses,
      winrate: total > 0 ? Math.round((wins / total) * 100) : 0,
    };
  });

  // Tendencia ELO (comparar primer y último mes)
  let eloTrend: 'up' | 'down' | 'flat' = 'flat';
  let eloChange12m = 0;
  if (months.length >= 2) {
    const diff = months[months.length - 1].avgElo - months[0].avgElo;
    eloChange12m = diff;
    eloTrend = diff > 5 ? 'up' : diff < -5 ? 'down' : 'flat';
  }

  return NextResponse.json({
    userId,
    months,
    eloTrend,
    eloChange12m,
  } satisfies MonthlyStatsResponse);
}
