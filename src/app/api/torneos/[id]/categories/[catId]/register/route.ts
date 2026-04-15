import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/torneos/:id/categories/:catId/register
// Inscribir una pareja en la categoría — valida ELO de ambos jugadores
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string; catId: string } }
) {
  const { id: torneoId, catId: categoriaId } = params;
  const body = await req.json();

  const { usuario_id, companero_nombre, companero_usuario_id } = body;

  if (!usuario_id) {
    return NextResponse.json({ error: 'usuario_id es requerido' }, { status: 400 });
  }

  // 1. Verificar que la categoría existe y pertenece al torneo
  const { data: categoria, error: catError } = await supabaseAdmin
    .from('torneo_categorias')
    .select('id, estado, max_parejas, nombre, elo_min, elo_max')
    .eq('id', categoriaId)
    .eq('torneo_id', torneoId)
    .single();

  if (catError || !categoria) {
    return NextResponse.json({ error: 'Categoría no encontrada' }, { status: 404 });
  }

  if (categoria.estado === 'closed') {
    return NextResponse.json({ error: 'La categoría está cerrada' }, { status: 400 });
  }

  if (categoria.estado === 'full') {
    return NextResponse.json({ error: 'La categoría está completa' }, { status: 400 });
  }

  // 2. Validar ELO del jugador principal
  const { data: eloCheck1, error: eloErr1 } = await supabaseAdmin.rpc(
    'validate_player_elo_for_category',
    { p_usuario_id: usuario_id, p_categoria_id: categoriaId }
  );

  if (eloErr1) {
    return NextResponse.json({ error: eloErr1.message }, { status: 500 });
  }

  if (!eloCheck1) {
    const { data: eloRow } = await supabaseAdmin.rpc('get_player_elo', {
      p_usuario_id: usuario_id,
    });
    return NextResponse.json(
      {
        error: `Tu ELO (${eloRow ?? 1200}) no califica para "${categoria.nombre}". Rango requerido: ${categoria.elo_min ?? 0} - ${categoria.elo_max ?? '∞'}`,
      },
      { status: 422 }
    );
  }

  // 3. Validar ELO del compañero (si se conoce su usuario_id)
  if (companero_usuario_id) {
    const { data: eloCheck2, error: eloErr2 } = await supabaseAdmin.rpc(
      'validate_player_elo_for_category',
      { p_usuario_id: companero_usuario_id, p_categoria_id: categoriaId }
    );

    if (eloErr2) {
      return NextResponse.json({ error: eloErr2.message }, { status: 500 });
    }

    if (!eloCheck2) {
      const { data: eloRow2 } = await supabaseAdmin.rpc('get_player_elo', {
        p_usuario_id: companero_usuario_id,
      });
      return NextResponse.json(
        {
          error: `El ELO de tu compañero (${eloRow2 ?? 1200}) no califica para "${categoria.nombre}". Rango requerido: ${categoria.elo_min ?? 0} - ${categoria.elo_max ?? '∞'}`,
        },
        { status: 422 }
      );
    }
  }

  // 4. Verificar que no está ya inscripto en esta categoría
  const { count: existingCount } = await supabaseAdmin
    .from('torneo_inscripciones')
    .select('id', { count: 'exact', head: true })
    .eq('torneo_id', torneoId)
    .eq('usuario_id', usuario_id)
    .eq('estado', 'inscripto');

  if ((existingCount ?? 0) > 0) {
    return NextResponse.json(
      { error: 'Ya estás inscripto en este torneo' },
      { status: 409 }
    );
  }

  // 5. Inscribir
  const parejaKey = `manual-${Date.now()}`;
  const { data: inscripcion, error: inscError } = await supabaseAdmin
    .from('torneo_inscripciones')
    .insert({
      torneo_id: torneoId,
      usuario_id,
      categoria_id: categoriaId,
      companero_nombre: companero_nombre ?? null,
      estado: 'inscripto',
      origen: 'jugador',
      pareja_key: parejaKey,
    })
    .select()
    .single();

  if (inscError) {
    return NextResponse.json({ error: inscError.message }, { status: 500 });
  }

  return NextResponse.json(inscripcion, { status: 201 });
}
