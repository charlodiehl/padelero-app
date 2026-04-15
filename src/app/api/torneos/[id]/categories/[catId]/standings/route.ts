import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/torneos/:id/categories/:catId/standings
// Clasificación de jugadores inscriptos en una categoría
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string; catId: string } }
) {
  const { id: torneoId, catId: categoriaId } = params;

  const { data, error } = await supabaseAdmin
    .from('torneo_category_standings')
    .select('*')
    .eq('torneo_id', torneoId)
    .eq('categoria_id', categoriaId)
    .order('seed', { ascending: true, nullsFirst: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
