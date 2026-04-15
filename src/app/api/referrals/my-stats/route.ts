import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/referrals/my-stats?userId=<uuid>
// Estadísticas de referidos del jugador
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'userId requerido' }, { status: 400 });
  }

  const { data: code } = await supabaseAdmin
    .from('referral_codes')
    .select('id, codigo, usos_totales, creditos_ganados_ars')
    .eq('user_id', userId)
    .eq('tipo', 'jugador')
    .single();

  const { data: referrals } = code
    ? await supabaseAdmin
        .from('referrals')
        .select('id, estado, referred_user_id, recompensa_referidor_ars, completado_at, created_at')
        .eq('referral_code_id', code.id)
        .order('created_at', { ascending: false })
    : { data: [] };

  const pendientes  = referrals?.filter(r => r.estado === 'pendiente').length  ?? 0;
  const completados = referrals?.filter(r => r.estado === 'completado').length ?? 0;
  const creditosGanados = referrals
    ?.filter(r => r.estado === 'completado')
    .reduce((sum, r) => sum + (r.recompensa_referidor_ars ?? 0), 0) ?? 0;

  const { data: creditsData } = await supabaseAdmin
    .from('user_credits')
    .select('monto_ars')
    .eq('user_id', userId)
    .is('usado_at', null)
    .gt('expira_at', new Date().toISOString());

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
