import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { CreateDiscountCodeDto, DiscountCodeWithStats } from '@/types/discount-codes';

// GET /api/clubs/:id/discount-codes — listar códigos del club con stats
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const supabase = createServerClient();

  const { data: codes, error } = await supabase
    .from('discount_codes')
    .select(`
      *,
      total_descontado_ars:discount_code_uses(descuento_aplicado_ars)
    `)
    .eq('club_id', params.id)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Calcular stats
  const withStats: DiscountCodeWithStats[] = (codes ?? []).map((c: any) => {
    const totalDescontado = (c.total_descontado_ars as { descuento_aplicado_ars: number }[])
      .reduce((sum, u) => sum + u.descuento_aplicado_ars, 0);
    return {
      ...c,
      total_descontado_ars: totalDescontado,
      usos_restantes: c.max_usos_total !== null ? c.max_usos_total - c.usos_actuales : null,
    };
  });

  return NextResponse.json(withStats);
}

// POST /api/clubs/:id/discount-codes — crear código (admin/owner)
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const supabase = createServerClient();

  let body: CreateDiscountCodeDto;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  // Validaciones básicas
  if (!body.codigo || !body.tipo || body.valor === undefined) {
    return NextResponse.json({ error: 'Faltan campos requeridos: codigo, tipo, valor.' }, { status: 400 });
  }
  if (!['percent', 'fixed', 'free'].includes(body.tipo)) {
    return NextResponse.json({ error: 'tipo debe ser percent, fixed o free.' }, { status: 400 });
  }
  if (body.tipo === 'percent' && (body.valor < 0 || body.valor > 100)) {
    return NextResponse.json({ error: 'Para tipo percent, valor debe estar entre 0 y 100.' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('discount_codes')
    .insert({
      club_id: params.id,
      codigo: body.codigo.toUpperCase().trim(),
      tipo: body.tipo,
      valor: body.valor,
      descripcion: body.descripcion ?? null,
      min_reserva_ars: body.min_reserva_ars ?? 0,
      max_usos_total: body.max_usos_total ?? null,
      max_usos_por_usuario: body.max_usos_por_usuario ?? 1,
      cancha_id: body.cancha_id ?? null,
      horario_inicio: body.horario_inicio ?? null,
      horario_fin: body.horario_fin ?? null,
      dias_semana: body.dias_semana ?? null,
      vence_at: body.vence_at ?? null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Ya existe un código con ese nombre en este club.' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
