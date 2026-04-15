import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/torneos/:id/categories
// Lista categorías del torneo con cupos disponibles y ELO requerido
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: torneoId } = params;

  const { data: categories, error } = await supabaseAdmin
    .from('torneo_categorias')
    .select(`
      id,
      nombre,
      elo_min,
      elo_max,
      max_parejas,
      precio_inscripcion,
      estado,
      created_at
    `)
    .eq('torneo_id', torneoId)
    .order('elo_min', { ascending: false, nullsFirst: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Enriquecer con cupos disponibles
  const enriched = await Promise.all(
    (categories ?? []).map(async (cat) => {
      const { count } = await supabaseAdmin
        .from('torneo_inscripciones')
        .select('id', { count: 'exact', head: true })
        .eq('categoria_id', cat.id)
        .eq('estado', 'inscripto');

      return {
        ...cat,
        parejas_inscriptas: count ?? 0,
        cupos_disponibles: cat.max_parejas - (count ?? 0),
      };
    })
  );

  return NextResponse.json(enriched);
}

// POST /api/torneos/:id/categories
// Crear una nueva categoría para el torneo
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: torneoId } = params;
  const body = await req.json();

  const { nombre, elo_min, elo_max, max_parejas, precio_inscripcion } = body;

  if (!nombre) {
    return NextResponse.json({ error: 'nombre es requerido' }, { status: 400 });
  }

  if (elo_min !== undefined && elo_max !== undefined && elo_min > elo_max) {
    return NextResponse.json(
      { error: 'elo_min no puede ser mayor a elo_max' },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from('torneo_categorias')
    .insert({
      torneo_id: torneoId,
      nombre,
      elo_min: elo_min ?? null,
      elo_max: elo_max ?? null,
      max_parejas: max_parejas ?? 16,
      precio_inscripcion: precio_inscripcion ?? 0,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
