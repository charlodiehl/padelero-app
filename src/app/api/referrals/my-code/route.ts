import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/referrals/my-code?userId=<uuid>
// Retorna (o crea) el código de referido del jugador
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'userId requerido' }, { status: 400 });
  }

  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .select('id, email')
    .eq('id', userId)
    .single();

  if (userError || !user) {
    return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
  }

  const { data, error } = await supabaseAdmin
    .rpc('get_or_create_player_referral_code', { p_user_id: userId });

  if (error) {
    console.error('[referrals/my-code] Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';
  return NextResponse.json({
    codigo: data,
    link: `${appUrl}/unirse/${data}`,
    whatsappText: encodeURIComponent(
      `¡Jugá pádel conmigo en Padelero! 🎾 Registrate con mi link y los dos ganamos $500 ARS de crédito para reservas: ${appUrl}/unirse/${data}`
    ),
  });
}
