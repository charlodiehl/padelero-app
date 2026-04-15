import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();

  const { data: instructor, error } = await supabase
    .from('instructors')
    .select('*')
    .eq('id', params.id)
    .single();

  if (error) {
    return NextResponse.json({ error: 'Instructor no encontrado' }, { status: 404 });
  }

  // Get upcoming classes for this instructor
  const { data: proximasClases } = await supabase
    .from('class_schedules')
    .select(`
      id,
      fecha_inicio,
      fecha_fin,
      class_types!inner (
        nombre,
        nivel,
        precio_ars,
        capacidad_max,
        club_id,
        instructor_id
      )
    `)
    .eq('class_types.instructor_id', params.id)
    .eq('estado', 'programada')
    .gt('fecha_inicio', new Date().toISOString())
    .order('fecha_inicio', { ascending: true })
    .limit(5);

  // Get recent reviews
  const { data: reviews } = await supabase
    .from('class_reviews')
    .select('rating, comentario, created_at')
    .eq('instructor_id', params.id)
    .order('created_at', { ascending: false })
    .limit(10);

  return NextResponse.json({
    data: {
      ...instructor,
      proximas_clases: proximasClases ?? [],
      reviews: reviews ?? [],
    },
  });
}
