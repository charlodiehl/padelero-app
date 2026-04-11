import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

function getDefaultDesde(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split('T')[0];
}

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const { searchParams } = new URL(request.url);
  const desde = searchParams.get('desde') || getDefaultDesde();
  const hasta = searchParams.get('hasta') || new Date().toISOString().split('T')[0];

  const { data: club, error: clubError } = await supabaseAdmin
    .from('clubes')
    .select('id, nombre')
    .eq('slug', params.slug)
    .single();

  if (clubError || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
  }

  const [reservasRes, canchasRes] = await Promise.all([
    supabaseAdmin
      .from('reservas')
      .select('id, fecha, hora_inicio, precio_total, estado, tipo, motivo_bloqueo, cancha_id')
      .eq('club_id', club.id)
      .gte('fecha', desde)
      .lte('fecha', hasta),
    supabaseAdmin
      .from('canchas')
      .select('id, nombre')
      .eq('club_id', club.id),
  ]);

  const reservas = reservasRes.data ?? [];
  const canchas = canchasRes.data ?? [];
  const canchaMap = Object.fromEntries(canchas.map((c) => [c.id, c.nombre]));

  // Reservas por día
  const porDia: Record<string, { fecha: string; total: number; confirmadas: number; monto: number }> = {};
  for (const r of reservas) {
    if (!porDia[r.fecha]) porDia[r.fecha] = { fecha: r.fecha, total: 0, confirmadas: 0, monto: 0 };
    porDia[r.fecha].total++;
    if (r.estado === 'confirmada') {
      porDia[r.fecha].confirmadas++;
      porDia[r.fecha].monto += r.precio_total;
    }
  }
  const reservasPorDia = Object.values(porDia).sort((a, b) => a.fecha.localeCompare(b.fecha));

  // Ranking de canchas (sólo no canceladas)
  const activas = reservas.filter((r) => r.estado !== 'cancelada');
  const porCancha: Record<string, { nombre: string; count: number; monto: number }> = {};
  for (const r of activas) {
    const nombre = canchaMap[r.cancha_id] ?? 'Desconocida';
    if (!porCancha[r.cancha_id]) porCancha[r.cancha_id] = { nombre, count: 0, monto: 0 };
    porCancha[r.cancha_id].count++;
    porCancha[r.cancha_id].monto += r.precio_total;
  }
  const rankingCanchas = Object.values(porCancha).sort((a, b) => b.count - a.count);

  // Distribución por hora
  const porHora: Record<string, number> = {};
  for (const r of activas) {
    const hora = r.hora_inicio.substring(0, 2) + ':00';
    porHora[hora] = (porHora[hora] ?? 0) + 1;
  }
  const distribucionHoras = Object.entries(porHora)
    .map(([hora, count]) => ({ hora, count }))
    .sort((a, b) => a.hora.localeCompare(b.hora));

  // Jugadores únicos (por teléfono en motivo_bloqueo)
  const telefonos = new Set(
    reservas
      .filter((r) => r.estado !== 'cancelada' && r.motivo_bloqueo)
      .map((r) => {
        const parts = r.motivo_bloqueo!.split(' - ');
        return parts[1] || parts[0];
      })
  );
  const jugadoresUnicos = telefonos.size;

  // Totales
  const confirmadas = reservas.filter((r) => r.estado === 'confirmada');
  const totalMonto = confirmadas.reduce((sum, r) => sum + r.precio_total, 0);
  const torneos = reservas.filter((r) => r.tipo === 'torneo').length;

  return NextResponse.json({
    club: { nombre: club.nombre },
    periodo: { desde, hasta },
    totales: {
      total_reservas: reservas.length,
      confirmadas: confirmadas.length,
      canceladas: reservas.filter((r) => r.estado === 'cancelada').length,
      pendientes: reservas.filter((r) => r.estado === 'pendiente').length,
      total_monto: totalMonto,
      jugadores_unicos: jugadoresUnicos,
      torneos,
    },
    reservasPorDia,
    rankingCanchas,
    distribucionHoras,
  });
}
