import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/canchas/:id/price-preview?fecha=YYYY-MM-DD&hora=HH:MM
// Previsualizar precio final para un slot específico
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { searchParams } = new URL(req.url);
  const fecha = searchParams.get('fecha');
  const hora = searchParams.get('hora');

  if (!fecha || !hora) {
    return NextResponse.json(
      { error: 'Se requieren los parámetros: fecha (YYYY-MM-DD) y hora (HH:MM)' },
      { status: 400 }
    );
  }

  // Validar formato
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return NextResponse.json({ error: 'Formato de fecha inválido. Use YYYY-MM-DD' }, { status: 400 });
  }
  if (!/^\d{2}:\d{2}$/.test(hora)) {
    return NextResponse.json({ error: 'Formato de hora inválido. Use HH:MM' }, { status: 400 });
  }

  // Calcular hora_fin (asumimos turno de 90 minutos por defecto)
  const [h, m] = hora.split(':').map(Number);
  const finMinutes = h * 60 + m + 90;
  const horaFin = `${String(Math.floor(finMinutes / 60) % 24).padStart(2, '0')}:${String(finMinutes % 60).padStart(2, '0')}`;

  // Llamar a la función SQL
  const { data, error } = await supabaseAdmin.rpc('calculate_slot_price', {
    p_cancha_id: params.id,
    p_fecha: fecha,
    p_hora_inicio: hora,
    p_hora_fin: horaFin,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Obtener qué regla aplicó (para el label del badge)
  const { data: rules } = await supabaseAdmin
    .from('pricing_rules')
    .select('tipo, nombre, precio_ars, prioridad')
    .eq('cancha_id', params.id)
    .eq('activa', true)
    .order('prioridad', { ascending: false });

  // Determinar el tipo de precio para badge en el frontend
  const precio = Number(data);
  const { data: cancha } = await supabaseAdmin
    .from('canchas')
    .select('precio_custom')
    .eq('id', params.id)
    .single();

  const precioBase = cancha?.precio_custom ?? 0;
  let badge: string | null = null;

  if (rules && rules.length > 0) {
    // Si el precio es mayor al base → hora pico
    if (precio > precioBase) badge = 'Hora pico';
    // Si el precio es menor al base → precio especial
    else if (precio < precioBase) badge = 'Precio especial';
  }

  // Descripción de las reglas que aplican
  const dayOfWeek = new Date(fecha + 'T12:00:00').getDay();
  const horaDate = new Date(`2000-01-01T${hora}:00`);
  const aplicables = (rules ?? []).filter((r) => {
    if (r.tipo === 'peak' || r.tipo === 'valley' || r.tipo === 'base') return true;
    if (r.tipo === 'weekend' && (dayOfWeek === 0 || dayOfWeek === 6)) return true;
    return false;
  }).map((r) => r.nombre);

  const tooltip = aplicables.length > 0
    ? `Este precio incluye: ${aplicables.join(' + ')}`
    : null;

  return NextResponse.json({
    precio,
    precio_base: precioBase,
    badge,
    tooltip,
    fecha,
    hora_inicio: hora,
    hora_fin: horaFin,
  });
}
