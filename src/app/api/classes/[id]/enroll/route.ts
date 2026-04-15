import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();
  const body = await request.json();
  const { jugador_id, mp_payment_id } = body;

  if (!jugador_id) {
    return NextResponse.json({ error: 'jugador_id requerido' }, { status: 400 });
  }

  // Check capacity
  const { data: schedule, error: scheduleError } = await supabase
    .from('class_schedules')
    .select(`
      id,
      estado,
      class_types (capacidad_max),
      class_enrollments (count)
    `)
    .eq('id', params.id)
    .single();

  if (scheduleError || !schedule) {
    return NextResponse.json({ error: 'Clase no encontrada' }, { status: 404 });
  }

  if (schedule.estado !== 'programada') {
    return NextResponse.json({ error: 'La clase no está disponible' }, { status: 400 });
  }

  const inscriptosCount = (schedule.class_enrollments as unknown as { count: number }[])[0]?.count ?? 0;
  const capacidadMax = (schedule.class_types as unknown as { capacidad_max: number }).capacidad_max;
  const isFull = inscriptosCount >= capacidadMax;

  const { data, error } = await supabase
    .from('class_enrollments')
    .insert({
      schedule_id: params.id,
      jugador_id,
      estado: isFull ? 'lista_espera' : 'inscripto',
      mp_payment_id: mp_payment_id ?? null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Ya estás inscripto en esta clase' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // TODO: Send WhatsApp + Push confirmation

  return NextResponse.json({
    data,
    enLista: isFull,
    message: isFull ? 'Agregado a lista de espera' : 'Inscripción confirmada',
  }, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(request.url);
  const jugador_id = searchParams.get('jugador_id');

  if (!jugador_id) {
    return NextResponse.json({ error: 'jugador_id requerido' }, { status: 400 });
  }

  const { data: enrollment, error: findError } = await supabase
    .from('class_enrollments')
    .select('id, estado, schedule_id')
    .eq('schedule_id', params.id)
    .eq('jugador_id', jugador_id)
    .single();

  if (findError || !enrollment) {
    return NextResponse.json({ error: 'Inscripción no encontrada' }, { status: 404 });
  }

  const { error } = await supabase
    .from('class_enrollments')
    .update({ estado: 'cancelado' })
    .eq('id', enrollment.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // TODO: Check schedule time — if >2h before class, trigger MP refund
  // TODO: Promote next person from waitlist

  return NextResponse.json({ message: 'Inscripción cancelada' });
}
