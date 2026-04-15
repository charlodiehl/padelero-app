/**
 * GET /api/reservas/[id]/google-calendar-url
 * Genera la URL directa de Google Calendar con el evento pre-cargado.
 *
 * PAD-188
 */
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function formatGCalDate(fecha: string, hora: string): string {
  // Google Calendar espera: YYYYMMDDTHHMMSSZ (UTC) o YYYYMMDDTHHMMSS (local)
  const [y, m, d] = fecha.split('-');
  const [hh, mm] = hora.split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { data: reserva, error } = await supabase
    .from('user_upcoming_reservations_for_calendar')
    .select('*')
    .eq('id', params.id)
    .single();

  if (error || !reserva) {
    return new NextResponse('Reserva no encontrada', { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';

  const gcalParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Pádel — ${reserva.cancha_nombre} en ${reserva.club_nombre}`,
    dates: `${formatGCalDate(reserva.fecha, reserva.hora_inicio)}/${formatGCalDate(reserva.fecha, reserva.hora_fin)}`,
    details: `Club: ${reserva.club_nombre}\nCancha: ${reserva.cancha_nombre}\nVer reserva: ${baseUrl}/reservas/${reserva.id}`,
    location: reserva.club_direccion,
  });

  const url = `https://calendar.google.com/calendar/render?${gcalParams.toString()}`;

  return NextResponse.json({ url });
}
