import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const VENCIMIENTO_DIAS = 90;
const CREDITO_REFERIDO_ARS = 500; // crédito fijo para el referido en su primera reserva

// POST /api/referrals/activate
// Llamado internamente cuando una reserva pasa a "confirmada".
// Detecta si es la primera reserva del usuario y activa el beneficio de referido.
// body: { reservaId, usuarioId }
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('Authorization');
  if (authHeader !== `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const { reservaId, usuarioId } = body ?? {};

  if (!reservaId || !usuarioId) {
    return NextResponse.json({ error: 'reservaId y usuarioId requeridos' }, { status: 400 });
  }

  // Verificar referido pendiente para este usuario
  const { data: referral } = await supabaseAdmin
    .from('referrals')
    .select('id, referral_code_id, recompensa_referidor_ars')
    .eq('referred_user_id', usuarioId)
    .eq('estado', 'pendiente')
    .single();

  if (!referral) {
    return NextResponse.json({ ok: true, activated: false });
  }

  // Solo activar en la primera reserva confirmada
  const { count } = await supabaseAdmin
    .from('reservas')
    .select('id', { count: 'exact', head: true })
    .eq('usuario_id', usuarioId)
    .eq('estado', 'confirmada');

  if ((count ?? 0) > 1) {
    return NextResponse.json({ ok: true, activated: false });
  }

  // Obtener user_id del referente desde referral_code
  const { data: refCode } = await supabaseAdmin
    .from('referral_codes')
    .select('user_id')
    .eq('id', referral.referral_code_id)
    .single();

  if (!refCode?.user_id) {
    return NextResponse.json({ ok: false, error: 'Referente no encontrado' }, { status: 500 });
  }

  const now = new Date();
  const vence = new Date(now.getTime() + VENCIMIENTO_DIAS * 24 * 60 * 60 * 1000).toISOString();

  // Marcar referido como completado
  await supabaseAdmin
    .from('referrals')
    .update({
      estado: 'completado',
      reserva_trigger_id: reservaId,
      completado_at: now.toISOString(),
    })
    .eq('id', referral.id);

  // Crédito al referente
  await supabaseAdmin
    .from('user_credits')
    .insert({
      user_id: refCode.user_id,
      monto_ars: referral.recompensa_referidor_ars,
      concepto: 'referral',
      referral_id: referral.id,
      expira_at: vence,
    });

  // Crédito al referido
  await supabaseAdmin
    .from('user_credits')
    .insert({
      user_id: usuarioId,
      monto_ars: CREDITO_REFERIDO_ARS,
      concepto: 'referral',
      referral_id: referral.id,
      expira_at: vence,
    });

  // Actualizar acumulado en referral_codes
  const { data: rc } = await supabaseAdmin
    .from('referral_codes')
    .select('id, creditos_ganados_ars')
    .eq('id', referral.referral_code_id)
    .single();
  if (rc) {
    await supabaseAdmin
      .from('referral_codes')
      .update({
        creditos_ganados_ars: (rc.creditos_ganados_ars ?? 0) + referral.recompensa_referidor_ars,
      })
      .eq('id', rc.id);
  }

  // Notificaciones WhatsApp (si el módulo está disponible)
  try {
    const { data: referente } = await supabaseAdmin
      .from('users')
      .select('phone, whatsapp_opt_in, email')
      .eq('id', refCode.user_id)
      .single();

    const { data: referido } = await supabaseAdmin
      .from('users')
      .select('phone, whatsapp_opt_in, nombre')
      .eq('id', usuarioId)
      .single();

    if (referente?.whatsapp_opt_in && referente.phone) {
      const nombre = (referido as { nombre?: string })?.nombre ?? 'Tu amigo';
      await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/whatsapp/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` },
        body: JSON.stringify({
          phone: referente.phone,
          message: `🎾 ¡${nombre} completó su primera reserva en Padelero! $${referral.recompensa_referidor_ars} ARS fueron acreditados en tu cuenta 🎉`,
        }),
      }).catch(() => null);
    }
  } catch {
    // Notificaciones son best-effort, no bloquear el flujo
  }

  console.log(`[referrals/activate] Beneficio activado — referral ${referral.id}`);

  return NextResponse.json({
    ok: true,
    activated: true,
    referralId: referral.id,
    recompensa_referidor_ars: referral.recompensa_referidor_ars,
    credito_referido_ars: CREDITO_REFERIDO_ARS,
  });
}
