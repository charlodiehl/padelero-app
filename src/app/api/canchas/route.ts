import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/canchas?club_id=xxx OR ?slug=xxx
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const clubId = searchParams.get('club_id');
  const slug = searchParams.get('slug');

  if (!clubId && !slug) {
    return NextResponse.json({ error: 'Se requiere club_id o slug' }, { status: 400 });
  }

  let resolvedClubId = clubId;

  if (slug && !clubId) {
    const { data: club, error: clubError } = await supabaseAdmin
      .from('clubes')
      .select('id')
      .eq('slug', slug)
      .single();

    if (clubError || !club) {
      return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
    }
    resolvedClubId = club.id;
  }

  const { data, error } = await supabaseAdmin
    .from('canchas')
    .select('id, nombre, tipo, superficie, precio_custom, activa, numero')
    .eq('club_id', resolvedClubId)
    .eq('activa', true)
    .order('numero');

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ canchas: data });
}
