import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const MAX_REFERIDOS_POR_USUARIO = 20;
const RECOMPENSA_REFERIDOR_ARS = 500;
const RECOMPENSA_REFERIDO_PCT = 20;

// POST /api/referrals/apply
// body: { userId: string, codigo: string }
// Aplica un código de referido al registrarse (vincula al nuevo usuario con el referente)
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const { userId, codigo } = body ?? {};

  if (!userId || !codigo) {
    return NextResponse.json({ error: 'userId y codigo son requeridos' }, { status: 400 });
  }

  const codigoNorm = (codigo as string).toUpperCase().trim();

  // 1. Buscar el código
  const { data: refCode, error: codeError } = await supabaseAdmin
    .from('referral_codes')
    .select('id, user_id, club_id, tipo, usos_totales, activo')
    .eq('codigo', codigoNorm)
    .eq('tipo', 'jugador')
    .single();

  if (codeError || !refCode) {
    return NextResponse.json({ error: 'Código de referido no válido' }, { status: 404 });
  }

  if (!refCode.activo) {
    return NextResponse.json({ error: 'Este código ya no está activo' }, { status: 400 });
  }

  // 2. Anti-fraude: no auto-referidos
  if (refCode.user_id === userId) {
    return NextResponse.json({ error: 'No podés usar tu propio código de referido' }, { status: 400 });
  }

  // 3. Verificar que el referido no fue ya referenciado
  const { data: existingReferral } = await supabaseAdmin
    .from('referrals')
    .select('id')
    .eq('referred_user_id', userId)
    .single();

  if (existingReferral) {
    return NextResponse.json({ error: 'Ya fuiste referido por otro usuario' }, { status: 400 });
  }

  // 4. Verificar límite del referente
  const { count } = await supabaseAdmin
    .from('referrals')
    .select('id', { count: 'exact', head: true })
    .eq('referral_code_id', refCode.id)
    .in('estado', ['pendiente', 'completado']);

  if ((count ?? 0) >= MAX_REFERIDOS_POR_USUARIO) {
    return NextResponse.json(
      { error: 'El referente alcanzó el límite máximo de referidos' },
      { status: 400 },
    );
  }

  // 5. Crear el referido en estado pendiente
  const { data: newReferral, error: insertError } = await supabaseAdmin
    .from('referrals')
    .insert({
      referral_code_id: refCode.id,
      referred_user_id: userId,
      estado: 'pendiente',
      recompensa_referidor_ars: RECOMPENSA_REFERIDOR_ARS,
      recompensa_referido_pct: RECOMPENSA_REFERIDO_PCT,
    })
    .select('id')
    .single();

  if (insertError) {
    console.error('[referrals/apply] Error:', insertError.message);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // 6. Incrementar usos
  await supabaseAdmin
    .from('referral_codes')
    .update({ usos_totales: (refCode.usos_totales ?? 0) + 1 })
    .eq('id', refCode.id);

  return NextResponse.json({
    ok: true,
    referralId: newReferral.id,
    mensaje: 'Código aplicado. El beneficio se activa cuando completés tu primera reserva.',
    recompensa_referido_pct: RECOMPENSA_REFERIDO_PCT,
  });
}
