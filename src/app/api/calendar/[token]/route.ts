/**
 * GET /api/calendar/[token].ics
 * Feed iCal personal del usuario. El token reemplaza la autenticación
 * para que pueda suscribirse desde cualquier app de calendario.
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
  { params }: { params: { token: string } }
) {
  // Normalizar token (puede venir como "abc123.ics")
  const rawToken = params.token.replace(/\.ics$/, '');

  // Buscar usuario por calendar_token
  const { data: user, error: userErr } = await supabase
    .from('users')
    .select('id')
    .eq('calendar_token', rawToken)
    .single();

  if (userErr || !user) {
    return new NextResponse('Token inválido', { status: 404 });
  }

  // Incluir o no reservas pasadas (query param ?past=1)
  const includePast = request.nextUrl.searchParams.get('past') === '1';

  // Traer reservas del usuario desde la vista
  let query = supabase
    .from('user_upcoming_reservations_for_calendar')
    .select('*')
    .eq('usuario_id', user.id)
    .order('fecha', { ascending: true })
    .order('hora_inicio', { ascending: true });

  if (!includePast) {
    query = query.gte('fecha', new Date().toISOString().slice(0, 10));
  }

  const { data: reservas, error: resErr } = await query;

  if (resErr) {
    return new NextResponse('Error al obtener reservas', { status: 500 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';
  const events = (reservas ?? []).map((r) => reservaToICalEvent(r, baseUrl));
  const cal = buildCalendar(events, 'Mis Reservas — Padelero');

  return new NextResponse(cal, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="padelero.ics"',
      'Cache-Control': 'max-age=3600, s-maxage=3600',
    },
  });
}
