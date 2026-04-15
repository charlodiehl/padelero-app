import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { UpdateDiscountCodeDto } from '@/types/discount-codes';

// PATCH /api/clubs/:id/discount-codes/:codeId — editar o desactivar
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; codeId: string } },
) {
  const supabase = createServerClient();

  let body: UpdateDiscountCodeDto;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  // Asegurarse de que el código pertenece al club
  const { data: existing } = await supabase
    .from('discount_codes')
    .select('id')
    .eq('id', params.codeId)
    .eq('club_id', params.id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: 'Código no encontrado.' }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (body.codigo !== undefined) updates.codigo = body.codigo.toUpperCase().trim();
  if (body.tipo !== undefined) updates.tipo = body.tipo;
  if (body.valor !== undefined) updates.valor = body.valor;
  if (body.descripcion !== undefined) updates.descripcion = body.descripcion;
  if (body.min_reserva_ars !== undefined) updates.min_reserva_ars = body.min_reserva_ars;
  if (body.max_usos_total !== undefined) updates.max_usos_total = body.max_usos_total;
  if (body.max_usos_por_usuario !== undefined) updates.max_usos_por_usuario = body.max_usos_por_usuario;
  if (body.cancha_id !== undefined) updates.cancha_id = body.cancha_id;
  if (body.horario_inicio !== undefined) updates.horario_inicio = body.horario_inicio;
  if (body.horario_fin !== undefined) updates.horario_fin = body.horario_fin;
  if (body.dias_semana !== undefined) updates.dias_semana = body.dias_semana;
  if (body.vence_at !== undefined) updates.vence_at = body.vence_at;
  if (body.activo !== undefined) updates.activo = body.activo;

  const { data, error } = await supabase
    .from('discount_codes')
    .update(updates)
    .eq('id', params.codeId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

// DELETE /api/clubs/:id/discount-codes/:codeId — eliminar código
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; codeId: string } },
) {
  const supabase = createServerClient();

  // Verificar que pertenece al club
  const { data: existing } = await supabase
    .from('discount_codes')
    .select('id')
    .eq('id', params.codeId)
    .eq('club_id', params.id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: 'Código no encontrado.' }, { status: 404 });
  }

  const { error } = await supabase
    .from('discount_codes')
    .delete()
    .eq('id', params.codeId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return new NextResponse(null, { status: 204 });
}
