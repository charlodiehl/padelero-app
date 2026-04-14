import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// GET /api/referrals/leaderboard
// Top 10 referentes del mes (público)
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from('referral_leaderboard')
    .select('*');

  if (error) {
    console.error('[referrals/leaderboard] Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Anonimizar emails: solo mostrar alias antes del @
  const leaderboard = (data ?? []).map((row: Record<string, unknown>, idx: number) => ({
    posicion: idx + 1,
    alias: (row.email as string)?.split('@')[0] ?? 'jugador',
    codigo: row.codigo,
    referidos_completados: row.referidos_completados,
    creditos_ganados_ars: row.creditos_ganados_ars,
  }));

  return NextResponse.json({ leaderboard });
}
