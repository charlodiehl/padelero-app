import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

interface TimeSlot {
  cancha_id: string;
  cancha_nombre: string;
  tipo: string;
  hora_inicio: string;
  hora_fin: string;
  disponible: boolean;
  precio: number;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { searchParams } = request.nextUrl;
  const fecha = searchParams.get('fecha') ?? new Date().toISOString().split('T')[0];
  const clubId = params.id;

  const supabase = createServerClient();

  // Obtener el club
  const { data: club, error: clubError } = await supabase
    .from('clubes')
    .select('id, nombre, slug, horario_apertura, horario_cierre, duracion_turno_minutos, precio_base, activo')
    .eq('id', clubId)
    .single();

  if (clubError || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
  }

  if (!club.activo) {
    return NextResponse.json({ error: 'Club inactivo' }, { status: 404 });
  }

  // Obtener canchas del club
  const { data: canchas, error: canchasError } = await supabase
    .from('canchas')
    .select('id, nombre, tipo, precio_custom, duracion_turno_minutos, offset_minutos')
    .eq('club_id', clubId)
    .eq('activa', true);

  if (canchasError) {
    return NextResponse.json({ error: 'Error al obtener canchas' }, { status: 500 });
  }

  // Obtener reservas existentes para esa fecha
  const { data: reservasExistentes } = await supabase
    .from('reservas')
    .select('cancha_id, hora_inicio, hora_fin, estado')
    .eq('club_id', clubId)
    .eq('fecha', fecha)
    .in('estado', ['pendiente', 'confirmada', 'pagada']);

  // Generar slots de tiempo para cada cancha
  const slots: TimeSlot[] = [];
  const [aperturaH, aperturaM] = (club.horario_apertura ?? '08:00').split(':').map(Number);
  const [cierreH, cierreM] = (club.horario_cierre ?? '22:00').split(':').map(Number);
  const duracion = club.duracion_turno_minutos ?? 90;

  for (const cancha of canchas ?? []) {
    const canchaDuracion = cancha.duracion_turno_minutos ?? duracion;
    const precio = cancha.precio_custom ?? club.precio_base;

    let slotStart = aperturaH * 60 + aperturaM + (cancha.offset_minutos ?? 0);
    const slotEnd = cierreH * 60 + cierreM;

    while (slotStart + canchaDuracion <= slotEnd) {
      const horaInicioStr = minutesToTime(slotStart);
      const horaFinStr = minutesToTime(slotStart + canchaDuracion);

      // Verificar si el slot está disponible
      const ocupado = (reservasExistentes ?? []).some(
        r =>
          r.cancha_id === cancha.id &&
          timesOverlap(r.hora_inicio, r.hora_fin, horaInicioStr, horaFinStr)
      );

      slots.push({
        cancha_id: cancha.id,
        cancha_nombre: cancha.nombre,
        tipo: cancha.tipo,
        hora_inicio: horaInicioStr,
        hora_fin: horaFinStr,
        disponible: !ocupado,
        precio,
      });

      slotStart += canchaDuracion;
    }
  }

  return NextResponse.json({
    club_id: club.id,
    club_nombre: club.nombre,
    slug: club.slug,
    fecha,
    slots,
    resumen: {
      total_slots: slots.length,
      disponibles: slots.filter(s => s.disponible).length,
      ocupados: slots.filter(s => !s.disponible).length,
    },
  });
}

function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

function timesOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  return start1 < end2 && end1 > start2;
}
