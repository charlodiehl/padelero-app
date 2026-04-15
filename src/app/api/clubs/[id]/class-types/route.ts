import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('class_types')
    .select(`
      *,
      instructors (id, foto_url, rating_promedio, especialidad)
    `)
    .eq('club_id', params.id)
    .eq('activa', true)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();
  const body = await request.json();

  const { instructor_id, nombre, descripcion, nivel, duracion_min, capacidad_max, precio_ars, categoria } = body;

  if (!instructor_id || !nombre || !nivel || !categoria) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('class_types')
    .insert({
      club_id: params.id,
      instructor_id,
      nombre,
      descripcion: descripcion ?? '',
      nivel,
      duracion_min: duracion_min ?? 60,
      capacidad_max: capacidad_max ?? 8,
      precio_ars: precio_ars ?? 0,
      categoria,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
