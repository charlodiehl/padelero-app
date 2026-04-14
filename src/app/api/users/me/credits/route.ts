import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// GET /api/users/me/credits?userId=<uuid>
// Saldo de créditos disponibles y detalle de movimientos
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'userId requerido' }, { status: 400 });
  }

  const now = new Date().toISOString();

  const { data: credits, error } = await supabaseAdmin
    .from('user_credits')
    .select('id, monto_ars, origen, vence_at, usado_at, created_at')
    .eq('usuario_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const disponibles = (credits ?? []).filter(
    c => c.usado_at === null && c.vence_at > now
  );

  const saldo = disponibles.reduce((sum, c) => sum + (c.monto_ars ?? 0), 0);

  return NextResponse.json({
    saldo_ars: saldo,
    disponibles,
    historial: credits ?? [],
  });
}

// POST /api/users/me/credits/apply
// Se llama desde el checkout de reserva para aplicar crédito
// body: { userId, reservaId, monto_ars }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const { userId, reservaId, monto_ars } = body ?? {};

  if (!userId || !reservaId || !monto_ars) {
    return NextResponse.json(
      { error: 'userId, reservaId y monto_ars son requeridos' },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();

  // Obtener créditos disponibles ordenados por vencimiento (usar los que vencen primero)
  const { data: credits } = await supabaseAdmin
    .from('user_credits')
    .select('id, monto_ars')
    .eq('usuario_id', userId)
    .is('usado_at', null)
    .gt('vence_at', now)
    .order('vence_at', { ascending: true });

  const saldo = (credits ?? []).reduce((sum, c) => sum + (c.monto_ars ?? 0), 0);

  if (saldo < monto_ars) {
    return NextResponse.json(
      { error: `Saldo insuficiente. Disponible: $${saldo} ARS` },
      { status: 400 },
    );
  }

  // Marcar créditos como usados (FIFO por vencimiento)
  let restante = monto_ars;
  for (const credit of credits ?? []) {
    if (restante <= 0) break;
    await supabaseAdmin
      .from('user_credits')
      .update({ usado_at: now, reserva_uso_id: reservaId })
      .eq('id', credit.id);
    restante -= credit.monto_ars;
  }

  return NextResponse.json({
    ok: true,
    monto_aplicado_ars: monto_ars,
    mensaje: `Se aplicaron $${monto_ars} ARS de crédito a la reserva.`,
  });
}
