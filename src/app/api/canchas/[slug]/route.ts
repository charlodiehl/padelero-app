import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { slug } = params;

  const { data: cancha, error } = await supabaseAdmin
    .from('canchas')
    .select(`
      id, nombre, tipo, superficie, precio_custom, activa, qr_slug,
      club:club_id (
        id, nombre, direccion, ciudad, provincia, telefono, email, instagram
      )
    `)
    .eq('qr_slug', slug)
    .eq('activa', true)
    .single();

  if (error || !cancha) {
    return NextResponse.json({ error: 'Cancha no encontrada' }, { status: 404 });
  }

  return NextResponse.json(cancha);
}
