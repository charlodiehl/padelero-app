import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// PATCH /api/panel/[slug]/reservas/[id] — update estado
export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string; id: string } }
) {
  const body = await req.json();
  const { estado } = body;

  const allowed = ['confirmada', 'pendiente', 'cancelada'];
  if (!estado || !allowed.includes(estado)) {
    return NextResponse.json({ error: 'Estado inválido' }, { status: 400 });
  }

  // Verify reserva belongs to this club
  const { data: club } = await supabaseAdmin
    .from('clubes')
    .select('id')
    .eq('slug', params.slug)
    .single();

  if (!club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
  }

  const { data, error } = await supabaseAdmin
    .from('reservas')
    .update({ estado, updated_at: new Date().toISOString() })
    .eq('id', params.id)
    .eq('club_id', club.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reserva: data });
}
