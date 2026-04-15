import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/canchas/:id/pricing-rules — listar reglas de precio de una cancha
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { data, error } = await supabaseAdmin
    .from('pricing_rules')
    .select('*')
    .eq('cancha_id', params.id)
    .order('prioridad', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ rules: data });
}

// POST /api/canchas/:id/pricing-rules — crear nueva regla
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido' }, { status: 400 });
  }

  const {
    club_id,
    nombre,
    tipo,
    precio_ars,
    dias_semana,
    hora_inicio,
    hora_fin,
    anticipacion_dias_min,
    anticipacion_dias_max,
    ocupacion_threshold,
    porcentaje_ajuste,
    activa,
    prioridad,
  } = body as Record<string, unknown>;

  if (!club_id || !nombre || !tipo || precio_ars === undefined) {
    return NextResponse.json(
      { error: 'Faltan campos requeridos: club_id, nombre, tipo, precio_ars' },
      { status: 400 }
    );
  }

  const validTipos = ['peak', 'valley', 'weekend', 'holiday', 'advance', 'surge', 'base'];
  if (!validTipos.includes(tipo as string)) {
    return NextResponse.json(
      { error: `Tipo inválido. Debe ser uno de: ${validTipos.join(', ')}` },
      { status: 400 }
    );
  }

  const { data, error } = await supabaseAdmin
    .from('pricing_rules')
    .insert({
      cancha_id: params.id,
      club_id,
      nombre,
      tipo,
      precio_ars,
      dias_semana: dias_semana ?? null,
      hora_inicio: hora_inicio ?? null,
      hora_fin: hora_fin ?? null,
      anticipacion_dias_min: anticipacion_dias_min ?? null,
      anticipacion_dias_max: anticipacion_dias_max ?? null,
      ocupacion_threshold: ocupacion_threshold ?? null,
      porcentaje_ajuste: porcentaje_ajuste ?? null,
      activa: activa !== undefined ? activa : true,
      prioridad: prioridad ?? 0,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ rule: data }, { status: 201 });
}
