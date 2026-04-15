import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const nivel = searchParams.get('nivel');
  const categoria = searchParams.get('categoria');
  const club_id = searchParams.get('club_id');
  const instructor_id = searchParams.get('instructor_id');
  const fecha_desde = searchParams.get('fecha_desde');
  const precio_max = searchParams.get('precio_max');
  const q = searchParams.get('q');

  const supabase = createServiceClient();

  let query = supabase
    .from('class_schedules')
    .select(`
      id,
      fecha_inicio,
      fecha_fin,
      estado,
      cancha_id,
      class_types!inner (
        id,
        nombre,
        descripcion,
        nivel,
        categoria,
        duracion_min,
        capacidad_max,
        precio_ars,
        club_id,
        instructors!inner (
          id,
          foto_url,
          rating_promedio,
          especialidad,
          bio
        )
      ),
      class_enrollments (count)
    `)
    .eq('estado', 'programada')
    .gt('fecha_inicio', new Date().toISOString())
    .order('fecha_inicio', { ascending: true });

  if (nivel) query = query.eq('class_types.nivel', nivel);
  if (categoria) query = query.eq('class_types.categoria', categoria);
  if (club_id) query = query.eq('class_types.club_id', club_id);
  if (instructor_id) query = query.eq('class_types.instructor_id', instructor_id);
  if (fecha_desde) query = query.gte('fecha_inicio', fecha_desde);
  if (precio_max) query = query.lte('class_types.precio_ars', Number(precio_max));
  if (q) query = query.ilike('class_types.nombre', `%${q}%`);

  const { data, error } = await query.limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
