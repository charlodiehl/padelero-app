/**
 * GET /api/clubs/:clubId/leaderboard
 *
 * Retorna el ranking ELO de jugadores para un club.
 * Query params:
 *   - category: '1ra' | '2da' | '3ra' | 'libre' (opcional, sin filtro = todos)
 *   - limit: número de jugadores a retornar (default 50, max 100)
 *
 * Feature: PAD-35 — Sistema de ranking ELO
 */

import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: { clubId: string } }
) {
  const { clubId } = params;
  const { searchParams } = new URL(req.url);

  const category = searchParams.get('category');
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '50', 10), 100);

  const validCategories = ['1ra', '2da', '3ra', 'libre'];
  if (category && !validCategories.includes(category)) {
    return NextResponse.json(
      { error: 'Categoría inválida. Usar: 1ra, 2da, 3ra, libre' },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();

  let query = supabase
    .from('player_ratings')
    .select(`
      id,
      user_id,
      elo_rating,
      games_played,
      wins,
      losses,
      category,
      updated_at,
      users (
        id,
        email
      )
    `)
    .eq('club_id', clubId)
    .order('elo_rating', { ascending: false })
    .limit(limit);

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[leaderboard] Error fetching ratings:', error);
    return NextResponse.json({ error: 'Error al obtener el leaderboard' }, { status: 500 });
  }

  // Calcular winrate y posición
  const leaderboard = (data ?? []).map((row, index) => ({
    position: index + 1,
    userId: row.user_id,
    email: (row.users as unknown as { email: string } | null)?.email ?? null,
    eloRating: row.elo_rating,
    gamesPlayed: row.games_played,
    wins: row.wins,
    losses: row.losses,
    winrate: row.games_played > 0
      ? Math.round((row.wins / row.games_played) * 100)
      : 0,
    category: row.category,
    updatedAt: row.updated_at,
  }));

  return NextResponse.json({ clubId, category: category ?? 'all', leaderboard });
}
