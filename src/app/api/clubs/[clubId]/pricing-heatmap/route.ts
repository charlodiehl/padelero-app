import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { PricingHeatmapResponse, PricingHeatmapSlot } from '@/types/pricing';

interface RouteContext {
  params: { clubId: string };
}

const HORARIOS = ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00',
                  '15:00','16:00','17:00','18:00','19:00','20:00','21:00','22:00','23:00'];

// GET /api/clubs/:clubId/pricing-heatmap?semana=YYYY-MM-DD
export async function GET(req: NextRequest, { params }: RouteContext) {
  const supabase = createServerClient();
  const { clubId } = params;
  const semana = req.nextUrl.searchParams.get('semana') ?? new Date().toISOString().slice(0, 10);

  // Obtener canchas del club
  const { data: canchas, error: canchasError } = await supabase
    .from('canchas')
    .select('id')
    .eq('club_id', clubId)
    .limit(1);  // Usar la primera cancha como referencia para el heatmap

  if (canchasError || !canchas?.length) {
    return NextResponse.json({ error: 'Club o canchas no encontradas' }, { status: 404 });
  }

  const canchaRef = canchas[0].id;
  const slots: PricingHeatmapSlot[] = [];

  // Generar 7 días desde el lunes de la semana dada
  const semanaBase = new Date(semana + 'T00:00:00');
  const diaSemana = semanaBase.getDay();
  const lunes = new Date(semanaBase);
  lunes.setDate(semanaBase.getDate() - (diaSemana === 0 ? 6 : diaSemana - 1));

  for (let d = 0; d < 7; d++) {
    const dia = new Date(lunes);
    dia.setDate(lunes.getDate() + d);
    const diaStr = dia.toISOString().slice(0, 10);

    for (const hora of HORARIOS) {
      const [h, m] = hora.split(':').map(Number);
      const finMin = h * 60 + m + 90;
      const horaFin = `${String(Math.floor(finMin / 60)).padStart(2,'0')}:${String(finMin % 60).padStart(2,'0')}`;

      const { data: precio } = await supabase
        .rpc('calculate_slot_price', {
          p_cancha_id: canchaRef,
          p_fecha: diaStr,
          p_hora_inicio: hora,
          p_hora_fin: horaFin,
        });

      const precioNum = precio ?? 0;
      slots.push({
        dia: diaStr,
        hora,
        precio: precioNum,
        nivel: precioNum === 0 ? 'bajo' : precioNum > 5000 ? 'alto' : precioNum > 3000 ? 'medio' : 'bajo',
      });
    }
  }

  const response: PricingHeatmapResponse = {
    club_id: clubId,
    semana_inicio: lunes.toISOString().slice(0, 10),
    slots,
  };

  return NextResponse.json(response);
}
