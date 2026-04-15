import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { PricePreviewResult } from '@/types/pricing';

interface RouteContext {
  params: { canchaId: string };
}

// GET /api/canchas/:canchaId/price-preview?fecha=YYYY-MM-DD&hora=HH:MM&duracion=60
export async function GET(req: NextRequest, { params }: RouteContext) {
  const supabase = createServerClient();
  const { canchaId } = params;
  const searchParams = req.nextUrl.searchParams;
  const fecha = searchParams.get('fecha');
  const hora = searchParams.get('hora');
  const duracion = parseInt(searchParams.get('duracion') ?? '90');

  if (!fecha || !hora) {
    return NextResponse.json({ error: 'Parámetros fecha y hora requeridos' }, { status: 400 });
  }

  // Calcular hora_fin
  const [h, m] = hora.split(':').map(Number);
  const finMinutos = h * 60 + m + duracion;
  const horaFin = `${String(Math.floor(finMinutos / 60)).padStart(2, '0')}:${String(finMinutos % 60).padStart(2, '0')}`;

  // Llamar a la función SQL
  const { data: precioData, error: precioError } = await supabase
    .rpc('calculate_slot_price', {
      p_cancha_id: canchaId,
      p_fecha: fecha,
      p_hora_inicio: hora,
      p_hora_fin: horaFin,
    });

  if (precioError) {
    return NextResponse.json({ error: precioError.message }, { status: 500 });
  }

  // Precio base de la cancha
  const { data: cancha } = await supabase
    .from('canchas')
    .select('precio_hora')
    .eq('id', canchaId)
    .single();

  // Reglas aplicadas para desglose (informativo)
  const { data: reglas } = await supabase
    .from('pricing_rules')
    .select('nombre, tipo, precio_ars, prioridad')
    .eq('cancha_id', canchaId)
    .eq('activa', true)
    .order('prioridad', { ascending: false });

  const result: PricePreviewResult = {
    cancha_id: canchaId,
    fecha,
    hora_inicio: hora,
    hora_fin: horaFin,
    precio_base: cancha?.precio_hora ?? 0,
    precio_final: precioData ?? 0,
    reglas_aplicadas: reglas ?? [],
  };

  return NextResponse.json(result);
}
