import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// GET /api/referrals/my-stats?userId=<uuid>
// Estadísticas de referidos del usuario: invitados, completados, créditos ganados
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'userId requerido' }, { status: 400 });
  }

  // Obtener código y totales acumulados
  const { data: code } = await supabaseAdmin
    .from('referral_codes')
    .select('codigo, usos_totales, creditos_ganados_ars')
    .eq('usuario_id', userId)
    .single();

  // Conteo por estado
  const { data: referrals } = await supabaseAdmin
    .from('referrals')
    .select('id, estado, referido_id, beneficio_referente_ars, completado_at, created_at')
    .eq('referente_id', userId)
    .order('created_at', { ascending: false });

  const pendientes  = referrals?.filter(r => r.estado === 'pending').length  ?? 0;
  const completados = referrals?.filter(r => r.estado === 'completed').length ?? 0;
  const creditosGanados = referrals
    ?.filter(r => r.estado === 'completed')
    .reduce((sum, r) => sum + (r.beneficio_referente_ars ?? 0), 0) ?? 0;

  // Créditos disponibles (no usados y no vencidos)
  const { data: creditsData } = await supabaseAdmin
    .from('user_credits')
    .select('monto_ars')
    .eq('usuario_id', userId)
    .is('usado_at', null)
    .gt('vence_at', new Date().toISOString());

  const creditosDisponibles = creditsData?.reduce((sum, c) => sum + (c.monto_ars ?? 0), 0) ?? 0;

  return NextResponse.json({
    codigo: code?.codigo ?? null,
    referidos: {
      total: referrals?.length ?? 0,
      pendientes,
      completados,
    },
    creditos: {
      ganados_ars: creditosGanados,
      disponibles_ars: creditosDisponibles,
    },
    lista: referrals ?? [],
  });
}
