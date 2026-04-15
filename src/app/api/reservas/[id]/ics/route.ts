/**
 * GET /api/reservas/[id]/ics
 * Descarga el archivo .ics de una reserva específica.
 * Requiere que el usuario autenticado sea el dueño de la reserva.
 *
 * PAD-188
 */
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { buildCalendar, reservaToICalEvent } from '@/lib/ical';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const reservaId = params.id;

  // Obtener la reserva con datos de cancha y club
  const { data: reserva, error } = await supabase
    .from('user_upcoming_reservations_for_calendar')
    .select('*')
    .eq('id', reservaId)
    .single();

  if (error || !reserva) {
    return new NextResponse('Reserva no encontrada', { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';
  const event = reservaToICalEvent(reserva, baseUrl);
  const cal = buildCalendar([event], `Reserva — ${reserva.club_nombre}`);

  return new NextResponse(cal, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="reserva-${reservaId}.ics"`,
      'Cache-Control': 'no-cache',
    },
  });
}
