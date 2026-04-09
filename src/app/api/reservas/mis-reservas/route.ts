import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/reservas/mis-reservas?telefono=xxx
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const telefono = searchParams.get('telefono');

  if (!telefono) {
    return NextResponse.json({ error: 'Se requiere telefono' }, { status: 400 });
  }

  // Guest bookings store "nombre - telefono" in motivo_bloqueo
  const { data, error } = await supabaseAdmin
    .from('reservas')
    .select(`
      id, fecha, hora_inicio, hora_fin, precio_total, estado, created_at,
      cancha:canchas(nombre, tipo),
      club:clubes(nombre, slug)
    `)
    .like('motivo_bloqueo', `%${telefono}%`)
    .order('fecha', { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ reservas: data });
}
