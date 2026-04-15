import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

// GET /api/clubs/:id/discount-codes/:codeId/uses — historial de usos del código
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string; codeId: string } },
) {
  const supabase = createServerClient();

  // Verificar que el código pertenece al club
  const { data: code } = await supabase
    .from('discount_codes')
    .select('id')
    .eq('id', params.codeId)
    .eq('club_id', params.id)
    .single();

  if (!code) {
    return NextResponse.json({ error: 'Código no encontrado.' }, { status: 404 });
  }

  const { data: uses, error } = await supabase
    .from('discount_code_uses')
    .select(`
      id,
      descuento_aplicado_ars,
      used_at,
      usuario_id,
      reserva_id
    `)
    .eq('code_id', params.codeId)
    .order('used_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(uses ?? []);
}
