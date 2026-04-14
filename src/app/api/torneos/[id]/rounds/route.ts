import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/torneos/[id]/rounds
 *
 * Devuelve todas las rondas Americano/Mexicano del torneo con nombres de jugadores.
 */
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  // Fetch participants para map id→nombre
  const { data: participants, error: pErr } = await supabaseAdmin
    .from('tournament_participants')
    .select('id, name')
    .eq('tournament_id', id);

  if (pErr) {
    return NextResponse.json({ error: 'Error al cargar participantes' }, { status: 500 });
  }

  const idToName: Record<string, string> = {};
  (participants ?? []).forEach((p: { id: string; name: string }) => {
    idToName[p.id] = p.name;
  });

  const { data: rounds, error: rErr } = await supabaseAdmin
    .from('americano_rounds')
    .select('*')
    .eq('tournament_id', id)
    .order('ronda_numero', { ascending: true })
    .order('created_at', { ascending: true });

  if (rErr) {
    return NextResponse.json({ error: 'Error al cargar rondas' }, { status: 500 });
  }

  const enriched = (rounds ?? []).map((r) => ({
    ...r,
    player1_name: idToName[r.player1_id] ?? null,
    player2_name: idToName[r.player2_id] ?? null,
    player3_name: idToName[r.player3_id] ?? null,
    player4_name: idToName[r.player4_id] ?? null,
  }));

  return NextResponse.json({ rounds: enriched });
}
