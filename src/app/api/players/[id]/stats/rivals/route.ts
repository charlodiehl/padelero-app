/**
 * GET /api/players/:id/stats/rivals
 *
 * Top rivales del jugador: más frecuentes y más difíciles (menor winrate).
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

export interface RivalEntry {
  rivalId: string;
  rivalEmail: string;
  rivalUsername: string;
  totalGames: number;
  playerWins: number;
  playerLosses: number;
  playerWinrate: number;
  lastMatchAt: string | null;
}

export interface RivalsResponse {
  userId: string;
  mostFrequent: RivalEntry[];
  hardest: RivalEntry[];    // menor winrate del jugador
  easiest: RivalEntry[];    // mayor winrate del jugador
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

  // Partidos ganados (agregarlos por rival)
  const { data: wonData } = await supabase
    .from('match_results')
    .select('player_loser_id, played_at')
    .eq('player_winner_id', userId);

  // Partidos perdidos
  const { data: lostData } = await supabase
    .from('match_results')
    .select('player_winner_id, played_at')
    .eq('player_loser_id', userId);

  // Agrupar por rival
  const rivalMap = new Map<string, { wins: number; losses: number; lastMatchAt: string | null }>();

  for (const m of wonData ?? []) {
    const rivalId = m.player_loser_id;
    const entry = rivalMap.get(rivalId) ?? { wins: 0, losses: 0, lastMatchAt: null };
    entry.wins += 1;
    if (!entry.lastMatchAt || m.played_at > entry.lastMatchAt) entry.lastMatchAt = m.played_at;
    rivalMap.set(rivalId, entry);
  }

  for (const m of lostData ?? []) {
    const rivalId = m.player_winner_id;
    const entry = rivalMap.get(rivalId) ?? { wins: 0, losses: 0, lastMatchAt: null };
    entry.losses += 1;
    if (!entry.lastMatchAt || m.played_at > entry.lastMatchAt) entry.lastMatchAt = m.played_at;
    rivalMap.set(rivalId, entry);
  }

  if (rivalMap.size === 0) {
    return NextResponse.json({
      userId,
      mostFrequent: [],
      hardest: [],
      easiest: [],
    } satisfies RivalsResponse);
  }

  // Enriquecer con datos de usuario
  const rivalIds = Array.from(rivalMap.keys());
  const { data: usersData } = await supabase
    .from('users')
    .select('id, email')
    .in('id', rivalIds);

  const userMap = new Map((usersData ?? []).map((u) => [u.id, u]));

  const rivals: RivalEntry[] = Array.from(rivalMap.entries())
    .filter(([_, r]) => r.wins + r.losses >= 1)
    .map(([rivalId, r]) => {
      const user = userMap.get(rivalId);
      const email = user?.email ?? 'jugador@desconocido.com';
      const username = email.split('@')[0];
      const totalGames = r.wins + r.losses;
      return {
        rivalId,
        rivalEmail: email,
        rivalUsername: username,
        totalGames,
        playerWins: r.wins,
        playerLosses: r.losses,
        playerWinrate: totalGames > 0 ? Math.round((r.wins / totalGames) * 100) : 0,
        lastMatchAt: r.lastMatchAt,
      };
    });

  const minGamesForRanking = 2;
  const qualified = rivals.filter((r) => r.totalGames >= minGamesForRanking);

  const mostFrequent = [...rivals]
    .sort((a, b) => b.totalGames - a.totalGames)
    .slice(0, 5);

  const hardest = [...qualified]
    .sort((a, b) => a.playerWinrate - b.playerWinrate)
    .slice(0, 5);

  const easiest = [...qualified]
    .sort((a, b) => b.playerWinrate - a.playerWinrate)
    .slice(0, 5);

  return NextResponse.json({
    userId,
    mostFrequent,
    hardest,
    easiest,
  } satisfies RivalsResponse);
}
