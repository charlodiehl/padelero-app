import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

// GET /api/referrals/my-code?userId=<uuid>
// Retorna (o crea) el código de referido del usuario
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'userId requerido' }, { status: 400 });
  }

  // Verificar que el usuario existe
  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('id', userId)
    .single();

  if (userError || !user) {
    return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
  }

  // Obtener o crear código de referido via función SQL
  const { data, error } = await supabaseAdmin
    .rpc('get_or_create_referral_code', { p_usuario_id: userId });

  if (error) {
    console.error('[referrals/my-code] Error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';
  return NextResponse.json({
    codigo: data,
    link: `${appUrl}/r/${data}`,
  });
}
