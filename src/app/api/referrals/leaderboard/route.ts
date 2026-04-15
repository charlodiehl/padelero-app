import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/leaderboard/referrals (alias también en /api/referrals/leaderboard)
// Top 10 referentes del mes
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('referral_leaderboard')
    .select('*');

  if (error) {
    console.error('[referrals/leaderboard] Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const leaderboard = (data ?? []).map((row: Record<string, unknown>, idx: number) => ({
    posicion: idx + 1,
    alias: (row.email as string)?.split('@')[0] ?? 'jugador',
    codigo: row.codigo,
    referidos_completados: row.referidos_completados,
    creditos_ganados_ars: row.creditos_ganados_ars,
  }));

  return NextResponse.json({ leaderboard });
}
