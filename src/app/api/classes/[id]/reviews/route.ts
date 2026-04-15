import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();
  const body = await request.json();
  const { enrollment_id, jugador_id, instructor_id, rating, comentario } = body;

  if (!enrollment_id || !jugador_id || !instructor_id || !rating) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  if (rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'El rating debe ser entre 1 y 5' }, { status: 400 });
  }

  // Verify the enrollment belongs to this schedule and jugador
  const { data: enrollment, error: enrollError } = await supabase
    .from('class_enrollments')
    .select('id, estado')
    .eq('id', enrollment_id)
    .eq('schedule_id', params.id)
    .eq('jugador_id', jugador_id)
    .single();

  if (enrollError || !enrollment) {
    return NextResponse.json({ error: 'Inscripción no válida' }, { status: 403 });
  }

  if (enrollment.estado !== 'inscripto') {
    return NextResponse.json({ error: 'Solo inscriptos confirmados pueden dejar reseña' }, { status: 403 });
  }

  const { data, error } = await supabase
    .from('class_reviews')
    .insert({ enrollment_id, jugador_id, instructor_id, rating, comentario: comentario ?? null })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Ya dejaste una reseña para esta clase' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
