import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { calculateElo, ELO_INITIAL } from '@/lib/elo';

interface ResultBody {
  ganador_id: string;
  perdedor_id: string;
  score?: string; // ej: "6-4 7-5"
}

interface RatingRow {
  user_id: string;
  rating: number;
  games_played: number;
}

/**
 * POST /api/challenges/[id]/result
 *
 * Carga el resultado del partido de un desafío aceptado.
 * 1. Valida que el challenge esté en estado 'accepted'
 * 2. Crea el registro en challenge_results
 * 3. Actualiza ELO de ambos jugadores en player_ratings
 * 4. Marca el challenge como 'played'
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: challengeId } = params;

  let body: ResultBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 });
  }

  const { ganador_id, perdedor_id, score } = body;
  if (!ganador_id || !perdedor_id) {
    return NextResponse.json({ error: 'ganador_id y perdedor_id son requeridos' }, { status: 400 });
  }

  if (ganador_id === perdedor_id) {
    return NextResponse.json({ error: 'ganador y perdedor deben ser distintos' }, { status: 400 });
  }

  // Fetch challenge
  const { data: challenge, error: fetchErr } = await supabaseAdmin
    .from('challenges')
    .select('*')
    .eq('id', challengeId)
    .single();

  if (fetchErr || !challenge) {
    return NextResponse.json({ error: 'Desafío no encontrado' }, { status: 404 });
  }

  if (challenge.estado !== 'accepted') {
    return NextResponse.json(
      { error: `No se puede cargar resultado de un desafío en estado '${challenge.estado}'` },
      { status: 409 }
    );
  }

  // Validar que ganador y perdedor sean los jugadores del challenge
  const players = [challenge.challenger_id, challenge.challenged_id];
  if (!players.includes(ganador_id) || !players.includes(perdedor_id)) {
    return NextResponse.json(
      { error: 'ganador_id y perdedor_id deben ser los jugadores del desafío' },
      { status: 400 }
    );
  }

  // Fetch ratings actuales
  const { data: ratings } = await supabaseAdmin
    .from('player_ratings')
    .select('user_id, rating, games_played')
    .in('user_id', [ganador_id, perdedor_id]);

  const ganadorRating = (ratings as RatingRow[])?.find((r) => r.user_id === ganador_id);
  const perdedorRating = (ratings as RatingRow[])?.find((r) => r.user_id === perdedor_id);

  const eloResult = calculateElo(
    {
      rating: ganadorRating?.rating ?? ELO_INITIAL,
      gamesPlayed: ganadorRating?.games_played ?? 0,
    },
    {
      rating: perdedorRating?.rating ?? ELO_INITIAL,
      gamesPlayed: perdedorRating?.games_played ?? 0,
    }
  );

  // Crear challenge_result
  const { data: result, error: resultErr } = await supabaseAdmin
    .from('challenge_results')
    .insert({
      challenge_id: challengeId,
      ganador_id,
      perdedor_id,
      score: score ?? null,
      elo_delta_ganador: eloResult.eloChange,
      elo_delta_perdedor: -eloResult.eloChange,
      played_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (resultErr || !result) {
    console.error('[challenges/result] Error insertando resultado:', resultErr);
    return NextResponse.json({ error: 'Error guardando el resultado' }, { status: 500 });
  }

  // Actualizar ELO en player_ratings (upsert)
  await Promise.all([
    supabaseAdmin.from('player_ratings').upsert(
      {
        user_id: ganador_id,
        rating: eloResult.newRatingWinner,
        games_played: (ganadorRating?.games_played ?? 0) + 1,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    ),
    supabaseAdmin.from('player_ratings').upsert(
      {
        user_id: perdedor_id,
        rating: eloResult.newRatingLoser,
        games_played: (perdedorRating?.games_played ?? 0) + 1,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    ),
  ]);

  // Marcar challenge como played y linkear resultado
  const { error: updateErr } = await supabaseAdmin
    .from('challenges')
    .update({
      estado: 'played',
      resultado_challenge_id: result.id,
    })
    .eq('id', challengeId);

  if (updateErr) {
    console.error('[challenges/result] Error actualizando challenge:', updateErr);
  }

  return NextResponse.json({
    message: 'Resultado registrado',
    result,
    elo: {
      ganador: {
        user_id: ganador_id,
        nuevo_rating: eloResult.newRatingWinner,
        delta: eloResult.eloChange,
      },
      perdedor: {
        user_id: perdedor_id,
        nuevo_rating: eloResult.newRatingLoser,
        delta: -eloResult.eloChange,
      },
    },
  });
}
