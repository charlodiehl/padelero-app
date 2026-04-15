/**
 * GET /api/players/:id/stats/patterns
 *
 * Patrones de juego del jugador:
 * - Hora del día con mayor win rate
 * - Día de la semana con mayor win rate
 * - Club donde más juega vs. donde más gana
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

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export interface PatternsResponse {
  bestHour: { hour: number; winrate: number; games: number } | null;
  bestDay: { dow: number; dayName: string; winrate: number; games: number } | null;
  worstHour: { hour: number; winrate: number; games: number } | null;
  worstDay: { dow: number; dayName: string; winrate: number; games: number } | null;
  favoriteClub: { clubId: string; games: number } | null;
  bestClub: { clubId: string; winrate: number; games: number } | null;
  hourlyStats: Array<{ hour: number; games: number; winrate: number }>;
  dailyStats: Array<{ dow: number; dayName: string; games: number; winrate: number }>;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: userId } = params;

  if (!userId) {
    return NextResponse.json({ error: 'ID de jugador inválido' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  // Obtener stats por hora y día desde la view
  const { data: timeStats, error: timeError } = await supabase
    .from('player_time_stats')
    .select('hour_local, dow, total_games, wins, winrate')
    .eq('user_id', userId);

  if (timeError) {
    console.error('[patterns] Error obteniendo time stats:', timeError);
    return NextResponse.json({ error: 'Error al obtener patrones' }, { status: 500 });
  }

  // Aggregate por hora (sumando distintos días de la semana)
  const hourMap = new Map<number, { games: number; wins: number }>();
  const dowMap = new Map<number, { games: number; wins: number }>();

  for (const row of timeStats ?? []) {
    const h = Number(row.hour_local);
    const d = Number(row.dow);
    const existing_h = hourMap.get(h) ?? { games: 0, wins: 0 };
    hourMap.set(h, {
      games: existing_h.games + (row.total_games ?? 0),
      wins: existing_h.wins + (row.wins ?? 0),
    });
    const existing_d = dowMap.get(d) ?? { games: 0, wins: 0 };
    dowMap.set(d, {
      games: existing_d.games + (row.total_games ?? 0),
      wins: existing_d.wins + (row.wins ?? 0),
    });
  }

  const hourlyStats = Array.from(hourMap.entries())
    .map(([hour, { games, wins }]) => ({
      hour,
      games,
      winrate: games > 0 ? Math.round((wins / games) * 100) : 0,
    }))
    .filter((h) => h.games >= 3) // solo horas con al menos 3 partidos
    .sort((a, b) => a.hour - b.hour);

  const dailyStats = Array.from(dowMap.entries())
    .map(([dow, { games, wins }]) => ({
      dow,
      dayName: DAY_NAMES[dow] ?? `Día ${dow}`,
      games,
      winrate: games > 0 ? Math.round((wins / games) * 100) : 0,
    }))
    .filter((d) => d.games >= 2)
    .sort((a, b) => a.dow - b.dow);

  // Mejor y peor hora (mínimo 3 partidos)
  const validHours = hourlyStats.filter((h) => h.games >= 3);
  const bestHour = validHours.length > 0
    ? validHours.reduce((best, h) => h.winrate > best.winrate ? h : best)
    : null;
  const worstHour = validHours.length > 0
    ? validHours.reduce((worst, h) => h.winrate < worst.winrate ? h : worst)
    : null;

  // Mejor y peor día (mínimo 2 partidos)
  const validDays = dailyStats.filter((d) => d.games >= 2);
  const bestDay = validDays.length > 0
    ? validDays.reduce((best, d) => d.winrate > best.winrate ? d : best)
    : null;
  const worstDay = validDays.length > 0
    ? validDays.reduce((worst, d) => d.winrate < worst.winrate ? d : worst)
    : null;

  // Club favorito y mejor club
  const { data: clubStats } = await supabase
    .from('player_ratings')
    .select('club_id, games_played, wins')
    .eq('user_id', userId)
    .order('games_played', { ascending: false });

  const favoriteClub = clubStats?.[0]
    ? { clubId: clubStats[0].club_id, games: clubStats[0].games_played }
    : null;

  const bestClub = clubStats && clubStats.length > 0
    ? clubStats
        .filter((c) => c.games_played >= 3)
        .map((c) => ({
          clubId: c.club_id,
          games: c.games_played,
          winrate: c.games_played > 0 ? Math.round((c.wins / c.games_played) * 100) : 0,
        }))
        .reduce<{ clubId: string; winrate: number; games: number } | null>((best, c) =>
          !best || c.winrate > best.winrate ? c : best, null)
    : null;

  const response: PatternsResponse = {
    bestHour,
    bestDay,
    worstHour,
    worstDay,
    favoriteClub,
    bestClub,
    hourlyStats,
    dailyStats,
  };

  return NextResponse.json(response);
}
