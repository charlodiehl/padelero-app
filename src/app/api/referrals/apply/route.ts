import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const MAX_REFERIDOS_POR_USUARIO = 20;
const BENEFICIO_REFERENTE_ARS = 500;
const BENEFICIO_REFERIDO_ARS = 500;

// POST /api/referrals/apply
// body: { userId: string, codigo: string }
// Aplica un código de referido al registrarse o desde el perfil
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
    .select('id, usuario_id, usos_totales')
    .eq('codigo', codigoNorm)
    .single();

  if (codeError || !refCode) {
    return NextResponse.json({ error: 'Código de referido no válido' }, { status: 404 });
  }

  // 2. Anti-fraude: no auto-referidos
  if (refCode.usuario_id === userId) {
    return NextResponse.json({ error: 'No podés usar tu propio código de referido' }, { status: 400 });
  }

  // 3. Verificar que el referido no fue ya referenciado por alguien
  const { data: existingReferral } = await supabaseAdmin
    .from('referrals')
    .select('id')
    .eq('referido_id', userId)
    .single();

  if (existingReferral) {
    return NextResponse.json({ error: 'Ya fuiste referido por otro usuario' }, { status: 400 });
  }

  // 4. Verificar límite de referidos activos del referente
  const { count } = await supabaseAdmin
    .from('referrals')
    .select('id', { count: 'exact', head: true })
    .eq('referente_id', refCode.usuario_id)
    .in('estado', ['pending', 'completed']);

  if ((count ?? 0) >= MAX_REFERIDOS_POR_USUARIO) {
    return NextResponse.json(
      { error: 'El referente alcanzó el límite máximo de referidos' },
      { status: 400 },
    );
  }

  // 5. Crear el referido en estado pending
  const { data: newReferral, error: insertError } = await supabaseAdmin
    .from('referrals')
    .insert({
      referente_id: refCode.usuario_id,
      referido_id: userId,
      codigo_usado: codigoNorm,
      estado: 'pending',
      beneficio_referente_ars: BENEFICIO_REFERENTE_ARS,
      beneficio_referido_ars: BENEFICIO_REFERIDO_ARS,
    })
    .select('id')
    .single();

  if (insertError) {
    console.error('[referrals/apply] Error al crear referido:', insertError.message);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  // 6. Incrementar contador de usos del código
  await supabaseAdmin
    .from('referral_codes')
    .update({ usos_totales: (refCode.usos_totales ?? 0) + 1 })
    .eq('id', refCode.id);

  return NextResponse.json({
    ok: true,
    referralId: newReferral.id,
    mensaje: 'Código aplicado. El beneficio se activa cuando completés tu primera reserva.',
    beneficio_referido_ars: BENEFICIO_REFERIDO_ARS,
  });
}
