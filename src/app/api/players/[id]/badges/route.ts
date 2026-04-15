// GET /api/players/:id/badges — badges del jugador (ganados + bloqueados con progreso)
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const supabase = getSupabaseAdmin();

  // Todos los badges del catálogo
  const { data: allBadges, error: badgesError } = await supabase
    .from('badge_definitions')
    .select('*')
    .order('categoria')
    .order('rareza');

  if (badgesError) {
    return NextResponse.json({ error: badgesError.message }, { status: 500 });
  }

  // Badges ya ganados por el jugador
  const { data: playerBadges, error: pbError } = await supabase
    .from('player_badges')
    .select('badge_id, earned_at')
    .eq('jugador_id', id);

  if (pbError) {
    return NextResponse.json({ error: pbError.message }, { status: 500 });
  }

  const earnedMap = new Map(
    (playerBadges ?? []).map((pb) => [pb.badge_id, pb.earned_at])
  );

  const result = (allBadges ?? []).map((badge) => ({
    badge,
    earned: earnedMap.has(badge.id),
    earned_at: earnedMap.get(badge.id) ?? null,
  }));

  return NextResponse.json({ badges: result });
}
