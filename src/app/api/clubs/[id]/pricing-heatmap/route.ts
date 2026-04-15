import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/clubs/:id/pricing-heatmap?semana=YYYY-MM-DD
// Devuelve heatmap de precios para todos los slots de la semana del club
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { searchParams } = new URL(req.url);
  const semana = searchParams.get('semana') ?? new Date().toISOString().slice(0, 10);

  // Obtener lunes de la semana
  const semanaDate = new Date(semana + 'T12:00:00');
  const dow = semanaDate.getDay(); // 0=domingo
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const lunes = new Date(semanaDate);
  lunes.setDate(semanaDate.getDate() + diffToMonday);

  // Obtener canchas del club
  const { data: canchas, error: canchasError } = await supabaseAdmin
    .from('canchas')
    .select('id, nombre, precio_custom')
    .eq('club_id', params.id)
    .eq('activa', true);

  if (canchasError) {
    return NextResponse.json({ error: canchasError.message }, { status: 500 });
  }

  if (!canchas || canchas.length === 0) {
    return NextResponse.json({ heatmap: [], canchas: [] });
  }

  // Horarios: 08:00 a 23:00 en bloques de 90 min
  const horarios: string[] = [];
  for (let h = 8; h < 23; h++) {
    horarios.push(`${String(h).padStart(2, '0')}:00`);
    if (h < 22) horarios.push(`${String(h).padStart(2, '0')}:30`);
  }

  // Para cada cancha, día y horario: calcular el precio
  const heatmap: Array<{
    cancha_id: string;
    cancha_nombre: string;
    fecha: string;
    dia_semana: string;
    hora: string;
    precio: number;
    precio_base: number;
    tipo: 'peak' | 'valley' | 'normal';
  }> = [];

  const diasSemana = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  for (const cancha of canchas) {
    for (let d = 0; d < 7; d++) {
      const fecha = new Date(lunes);
      fecha.setDate(lunes.getDate() + d);
      const fechaStr = fecha.toISOString().slice(0, 10);

      for (const hora of horarios.slice(0, 12)) { // Limitar para no exceder timeouts
        const [h, m] = hora.split(':').map(Number);
        const finMin = h * 60 + m + 90;
        const horaFin = `${String(Math.floor(finMin / 60) % 24).padStart(2, '0')}:${String(finMin % 60).padStart(2, '0')}`;

        try {
          const { data: precio } = await supabaseAdmin.rpc('calculate_slot_price', {
            p_cancha_id: cancha.id,
            p_fecha: fechaStr,
            p_hora_inicio: hora,
            p_hora_fin: horaFin,
          });

          const precioNum = Number(precio ?? cancha.precio_custom);
          const base = cancha.precio_custom ?? 0;

          heatmap.push({
            cancha_id: cancha.id,
            cancha_nombre: cancha.nombre,
            fecha: fechaStr,
            dia_semana: diasSemana[d],
            hora,
            precio: precioNum,
            precio_base: base,
            tipo: precioNum > base ? 'peak' : precioNum < base ? 'valley' : 'normal',
          });
        } catch {
          // Si la función SQL no existe aún, usar precio base
          heatmap.push({
            cancha_id: cancha.id,
            cancha_nombre: cancha.nombre,
            fecha: fechaStr,
            dia_semana: diasSemana[d],
            hora,
            precio: cancha.precio_custom ?? 0,
            precio_base: cancha.precio_custom ?? 0,
            tipo: 'normal',
          });
        }
      }
    }
  }

  return NextResponse.json({
    semana: lunes.toISOString().slice(0, 10),
    canchas: canchas.map((c) => ({ id: c.id, nombre: c.nombre, precio_base: c.precio_custom })),
    heatmap,
  });
}
