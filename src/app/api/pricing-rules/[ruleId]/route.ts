import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// PATCH /api/pricing-rules/:ruleId — editar regla
export async function PATCH(
  req: NextRequest,
  { params }: { params: { ruleId: string } }
) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  // Campos editables
  const allowedFields = [
    'nombre', 'tipo', 'precio_ars', 'dias_semana',
    'hora_inicio', 'hora_fin', 'anticipacion_dias_min',
    'anticipacion_dias_max', 'ocupacion_threshold',
    'porcentaje_ajuste', 'activa', 'prioridad',
  ];

  const updates: Record<string, unknown> = {};
  for (const field of allowedFields) {
    if (field in body) {
      updates[field] = body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'Sin campos para actualizar' }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from('pricing_rules')
    .update(updates)
    .eq('id', params.ruleId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ rule: data });
}

// DELETE /api/pricing-rules/:ruleId — eliminar regla
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { ruleId: string } }
) {
  const { error } = await supabaseAdmin
    .from('pricing_rules')
    .delete()
    .eq('id', params.ruleId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
