import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/referrals/info?codigo=<codigo>
// Info pública del código de referido (para landing page /unirse/:codigo)
export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get('codigo');
  if (!codigo) {
    return NextResponse.json({ error: 'codigo requerido' }, { status: 400 });
  }

  const codigoNorm = codigo.toUpperCase().trim();

  const { data: refCode, error } = await supabaseAdmin
    .from('referral_codes')
    .select('id, user_id, club_id, tipo, activo')
    .eq('codigo', codigoNorm)
    .single();

  if (error || !refCode) {
    return NextResponse.json({ error: 'Código no encontrado' }, { status: 404 });
  }

  if (!refCode.activo) {
    return NextResponse.json({ error: 'Este código ya no está activo' }, { status: 400 });
  }

  if (refCode.tipo === 'jugador' && refCode.user_id) {
    const { data: user } = await supabaseAdmin
      .from('users')
      .select('nombre, email, avatar_url')
      .eq('id', refCode.user_id)
      .single();

    const nombre = (user as { nombre?: string } | null)?.nombre
      ?? (user as { email?: string } | null)?.email?.split('@')[0]
      ?? 'Un jugador';

    return NextResponse.json({
      tipo: 'jugador',
      codigo: codigoNorm,
      invitadoPor: nombre,
      avatarUrl: (user as { avatar_url?: string } | null)?.avatar_url ?? null,
      beneficio: '20% de descuento en tu primera reserva',
      recompensaReferidor: '$500 ARS de crédito al referidor',
    });
  }

  // Club referral
  return NextResponse.json({
    tipo: 'club',
    codigo: codigoNorm,
    beneficio: '1 mes gratis de suscripción al registrar tu club',
  });
}
