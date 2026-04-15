// POST /api/players/:id/badges/check — forzar re-evaluación de badges
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const supabase = getSupabaseAdmin();

  // Llamar a la función SQL check_and_award_badges
  const { data, error } = await supabase.rpc('check_and_award_badges', {
    p_player_id: id,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const newBadgeIds: string[] = data ?? [];

  // Si se otorgaron badges nuevos, marcarlos como no notificados (ya lo hace la función)
  // Devolver los badges recién ganados con detalles
  let newBadges = [];
  if (newBadgeIds.length > 0) {
    const { data: badgeDefs } = await supabase
      .from('badge_definitions')
      .select('*')
      .in('id', newBadgeIds);
    newBadges = badgeDefs ?? [];
  }

  return NextResponse.json({
    awarded: newBadges.length,
    new_badges: newBadges,
  });
}
