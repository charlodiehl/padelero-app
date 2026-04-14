import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const VENCIMIENTO_DIAS = 90;

// POST /api/referrals/activate
// Llamado internamente cuando una reserva pasa a estado "confirmada".
// body: { reservaId, usuarioId }
// Detecta si es la primera reserva del usuario y activa el beneficio de referido.
export async function POST(req: NextRequest) {
  // Validar secret interno para evitar llamadas externas
  const authHeader = req.headers.get('Authorization');
  if (authHeader !== `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const { reservaId, usuarioId } = body ?? {};

  if (!reservaId || !usuarioId) {
    return NextResponse.json({ error: 'reservaId y usuarioId requeridos' }, { status: 400 });
  }

  // Verificar si el usuario tiene un referido pendiente
  const { data: referral } = await supabaseAdmin
    .from('referrals')
    .select('id, referente_id, beneficio_referente_ars, beneficio_referido_ars')
    .eq('referido_id', usuarioId)
    .eq('estado', 'pending')
    .single();

  if (!referral) {
    // No hay referido pendiente — nada que hacer
    return NextResponse.json({ ok: true, activated: false });
  }

  // Verificar que sea la primera reserva confirmada del usuario
  const { count } = await supabaseAdmin
    .from('reservas')
    .select('id', { count: 'exact', head: true })
    .eq('usuario_id', usuarioId)
    .eq('estado', 'confirmada');

  if ((count ?? 0) > 1) {
    // Ya tenía reservas previas — no es la primera
    return NextResponse.json({ ok: true, activated: false });
  }

  const now = new Date();
  const vence = new Date(now.getTime() + VENCIMIENTO_DIAS * 24 * 60 * 60 * 1000).toISOString();

  // Marcar referido como completado
  await supabaseAdmin
    .from('referrals')
    .update({
      estado: 'completed',
      reserva_trigger_id: reservaId,
      completado_at: now.toISOString(),
    })
    .eq('id', referral.id);

  // Otorgar crédito al referente
  await supabaseAdmin
    .from('user_credits')
    .insert({
      usuario_id: referral.referente_id,
      monto_ars: referral.beneficio_referente_ars,
      origen: 'referral',
      referral_id: referral.id,
      vence_at: vence,
    });

  // Otorgar crédito al referido
  await supabaseAdmin
    .from('user_credits')
    .insert({
      usuario_id: usuarioId,
      monto_ars: referral.beneficio_referido_ars,
      origen: 'referral',
      referral_id: referral.id,
      vence_at: vence,
    });

  // Actualizar acumulado en referral_codes del referente (fetch + update)
  const { data: rc } = await supabaseAdmin
    .from('referral_codes')
    .select('id, creditos_ganados_ars')
    .eq('usuario_id', referral.referente_id)
    .single();
  if (rc) {
    await supabaseAdmin
      .from('referral_codes')
      .update({ creditos_ganados_ars: (rc.creditos_ganados_ars ?? 0) + referral.beneficio_referente_ars })
      .eq('id', rc.id);
  }

  console.log(`[referrals/activate] Beneficio activado — referral ${referral.id}`);

  return NextResponse.json({
    ok: true,
    activated: true,
    referralId: referral.id,
    beneficio_referente_ars: referral.beneficio_referente_ars,
    beneficio_referido_ars: referral.beneficio_referido_ars,
  });
}
