import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('class_schedules')
    .select(`
      id,
      fecha_inicio,
      fecha_fin,
      estado,
      cancha_id,
      class_types (
        id,
        nombre,
        descripcion,
        nivel,
        categoria,
        duracion_min,
        capacidad_max,
        precio_ars,
        club_id,
        instructors (
          id,
          foto_url,
          rating_promedio,
          especialidad,
          bio,
          años_experiencia,
          certificaciones,
          total_clases
        )
      ),
      class_enrollments (
        id,
        estado
      )
    `)
    .eq('id', params.id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  return NextResponse.json({ data });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();
  const body = await request.json();

  const { data, error } = await supabase
    .from('class_schedules')
    .update({
      estado: body.estado,
      motivo_cancelacion: body.motivo_cancelacion ?? null,
    })
    .eq('id', params.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // TODO: If cancelled, trigger refunds and notifications (MP + WhatsApp/Push)

  return NextResponse.json({ data });
}
