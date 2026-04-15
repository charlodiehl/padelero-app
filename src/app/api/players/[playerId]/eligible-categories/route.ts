import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/players/:playerId/eligible-categories?torneoId=X
// Retorna qué categorías puede ingresar un jugador según su ELO actual
export async function GET(
  req: NextRequest,
  { params }: { params: { playerId: string } }
) {
  const { playerId } = params;
  const torneoId = req.nextUrl.searchParams.get('torneoId');

  if (!torneoId) {
    return NextResponse.json({ error: 'torneoId es requerido' }, { status: 400 });
  }

  // ELO actual del jugador
  const { data: elo } = await supabaseAdmin.rpc('get_player_elo', {
    p_usuario_id: playerId,
  });

  const playerElo: number = elo ?? 1200;

  // Categorías del torneo
  const { data: categories, error } = await supabaseAdmin
    .from('torneo_categorias')
    .select('id, nombre, elo_min, elo_max, max_parejas, precio_inscripcion, estado')
    .eq('torneo_id', torneoId)
    .order('elo_min', { ascending: false, nullsFirst: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Enriquecer con calificación del jugador y cupos
  const enriched = await Promise.all(
    (categories ?? []).map(async (cat) => {
      const califica =
        (cat.elo_min === null || playerElo >= cat.elo_min) &&
        (cat.elo_max === null || playerElo <= cat.elo_max);

      const { count } = await supabaseAdmin
        .from('torneo_inscripciones')
        .select('id', { count: 'exact', head: true })
        .eq('categoria_id', cat.id)
        .eq('estado', 'inscripto');

      return {
        ...cat,
        califica,
        elo_jugador: playerElo,
        parejas_inscriptas: count ?? 0,
        cupos_disponibles: cat.max_parejas - (count ?? 0),
      };
    })
  );

  return NextResponse.json(enriched);
}
