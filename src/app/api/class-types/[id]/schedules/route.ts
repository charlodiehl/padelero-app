import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();
  const body = await request.json();

  const { cancha_id, fecha_inicio, fecha_fin, recurrencia } = body;

  if (!fecha_inicio || !fecha_fin) {
    return NextResponse.json({ error: 'fecha_inicio y fecha_fin son requeridos' }, { status: 400 });
  }

  if (new Date(fecha_fin) <= new Date(fecha_inicio)) {
    return NextResponse.json({ error: 'fecha_fin debe ser posterior a fecha_inicio' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('class_schedules')
    .insert({
      class_type_id: params.id,
      cancha_id: cancha_id ?? null,
      fecha_inicio,
      fecha_fin,
      recurrencia: recurrencia ?? null,
      estado: 'programada',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
