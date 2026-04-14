import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/torneos/[id]/standings
 *
 * Devuelve la clasificación en tiempo real del torneo Americano/Mexicano.
 * Ordenada por puntos (desc), luego games_won (desc).
 */
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  const { data: participants } = await supabaseAdmin
    .from('tournament_participants')
    .select('id, name')
    .eq('tournament_id', id);

  const idToName: Record<string, string> = {};
  (participants ?? []).forEach((p: { id: string; name: string }) => {
    idToName[p.id] = p.name;
  });

  const { data: standings, error } = await supabaseAdmin
    .from('americano_standings')
    .select('*')
    .eq('tournament_id', id)
    .order('puntos', { ascending: false })
    .order('games_won', { ascending: false });

  if (error) {
    return NextResponse.json({ error: 'Error al cargar standings' }, { status: 500 });
  }

  const enriched = (standings ?? []).map((s, idx) => ({
    ...s,
    player_name: idToName[s.player_id] ?? '—',
    posicion: idx + 1,
  }));

  return NextResponse.json({ standings: enriched });
}
