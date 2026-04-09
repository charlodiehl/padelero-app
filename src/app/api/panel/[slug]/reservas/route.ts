import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/panel/[slug]/reservas?fecha=yyyy-mm-dd
export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { searchParams } = new URL(req.url);
  const fecha = searchParams.get('fecha');

  // Resolve club
  const { data: club, error: clubError } = await supabaseAdmin
    .from('clubes')
    .select('id, nombre, slug, horario_apertura, horario_cierre, precio_base')
    .eq('slug', params.slug)
    .single();

  if (clubError || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
  }

  let query = supabaseAdmin
    .from('reservas')
    .select(`
      id, fecha, hora_inicio, hora_fin, precio_total, estado, motivo_bloqueo, created_at,
      cancha:canchas(nombre, tipo)
    `)
    .eq('club_id', club.id)
    .order('fecha', { ascending: false })
    .order('hora_inicio', { ascending: true });

  if (fecha) {
    query = query.eq('fecha', fecha);
  } else {
    // Default: last 7 days + next 7 days
    const from = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    const to = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    query = query.gte('fecha', from).lte('fecha', to);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reservas: data, club });
}
