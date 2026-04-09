import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/reservas — crear reserva (guest o autenticado)
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { cancha_id, fecha, hora_inicio, hora_fin, nombre, telefono } = body;

  if (!cancha_id || !fecha || !hora_inicio || !hora_fin || !nombre || !telefono) {
    return NextResponse.json(
      { error: 'Faltan campos obligatorios: cancha_id, fecha, hora_inicio, hora_fin, nombre, telefono' },
      { status: 400 }
    );
  }

  // Verify cancha exists and get club info
  const { data: cancha, error: canchaError } = await supabaseAdmin
    .from('canchas')
    .select('id, club_id, precio_custom, duracion_turno_minutos')
    .eq('id', cancha_id)
    .eq('activa', true)
    .single();

  if (canchaError || !cancha) {
    return NextResponse.json({ error: 'Cancha no encontrada' }, { status: 404 });
  }

  const { data: club } = await supabaseAdmin
    .from('clubes')
    .select('precio_base')
    .eq('id', cancha.club_id)
    .single();

  const precio = cancha.precio_custom ?? club?.precio_base ?? 0;

  // Check for conflicts
  const { data: conflicto } = await supabaseAdmin
    .from('reservas')
    .select('id')
    .eq('cancha_id', cancha_id)
    .eq('fecha', fecha)
    .eq('hora_inicio', hora_inicio)
    .in('estado', ['confirmada', 'pendiente'])
    .maybeSingle();

  if (conflicto) {
    return NextResponse.json({ error: 'Ese horario ya está reservado' }, { status: 409 });
  }

  // Create booking
  const { data: reserva, error } = await supabaseAdmin
    .from('reservas')
    .insert({
      cancha_id,
      club_id: cancha.club_id,
      fecha,
      hora_inicio,
      hora_fin,
      precio_total: precio,
      comision_plataforma: 0,
      comision_porcentaje: 0,
      estado: 'confirmada',
      metodo_pago: 'pago_en_club',
      tipo: 'normal',
      // Store guest name + phone following existing convention
      motivo_bloqueo: `${nombre} - ${telefono}`,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reserva }, { status: 201 });
}
