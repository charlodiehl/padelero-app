import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin, SlotDisponible } from '@/lib/supabase';

// GET /api/canchas/[id]/disponibilidad?fecha=2026-04-10
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { searchParams } = new URL(req.url);
  const fecha = searchParams.get('fecha');

  if (!fecha) {
    return NextResponse.json({ error: 'Se requiere fecha (YYYY-MM-DD)' }, { status: 400 });
  }

  // Get cancha + club info for schedule
  const { data: cancha, error: canchaError } = await supabaseAdmin
    .from('canchas')
    .select('id, club_id, precio_custom, duracion_turno_minutos')
    .eq('id', params.id)
    .eq('activa', true)
    .single();

  if (canchaError || !cancha) {
    return NextResponse.json({ error: 'Cancha no encontrada' }, { status: 404 });
  }

  const { data: club, error: clubError } = await supabaseAdmin
    .from('clubes')
    .select('horario_apertura, horario_cierre, duracion_turno_minutos, precio_base')
    .eq('id', cancha.club_id)
    .single();

  if (clubError || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 500 });
  }

  const duracion = cancha.duracion_turno_minutos ?? club.duracion_turno_minutos ?? 90;
  const precio = cancha.precio_custom ?? club.precio_base;

  // Build all possible slots for the day
  const slots = generarSlots(club.horario_apertura, club.horario_cierre, duracion);

  // Get existing reservas for this cancha on this date
  const { data: reservas } = await supabaseAdmin
    .from('reservas')
    .select('hora_inicio, hora_fin')
    .eq('cancha_id', params.id)
    .eq('fecha', fecha)
    .in('estado', ['confirmada', 'pendiente']);

  const reservasSet = new Set(
    (reservas ?? []).map((r) => r.hora_inicio)
  );

  const slotsConDisponibilidad: (SlotDisponible & { precio: number })[] = slots.map((slot) => ({
    hora_inicio: slot.hora_inicio,
    hora_fin: slot.hora_fin,
    disponible: !reservasSet.has(slot.hora_inicio),
    precio,
  }));

  return NextResponse.json({ slots: slotsConDisponibilidad, duracion_minutos: duracion });
}

function generarSlots(apertura: string, cierre: string, duracionMin: number): SlotDisponible[] {
  const slots: SlotDisponible[] = [];

  const [hA, mA] = apertura.split(':').map(Number);
  let [hC, mC] = cierre.split(':').map(Number);

  // Handle midnight (24:00 or 00:00)
  if (hC === 0 || hC === 24) {
    hC = 24;
    mC = 0;
  }

  let currentMinutes = hA * 60 + mA;
  const closeMinutes = hC * 60 + mC;

  while (currentMinutes + duracionMin <= closeMinutes) {
    const startHH = Math.floor(currentMinutes / 60) % 24;
    const startMM = currentMinutes % 60;
    const endMinutes = currentMinutes + duracionMin;
    const endHH = Math.floor(endMinutes / 60) % 24;
    const endMM = endMinutes % 60;

    slots.push({
      hora_inicio: `${String(startHH).padStart(2, '0')}:${String(startMM).padStart(2, '0')}:00`,
      hora_fin: `${String(endHH).padStart(2, '0')}:${String(endMM).padStart(2, '0')}:00`,
      disponible: true,
    });

    currentMinutes += duracionMin;
  }

  return slots;
}
