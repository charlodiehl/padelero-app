/**
 * POST /api/users/me/calendar-token/regenerate
 * Rota el calendar_token del usuario autenticado.
 * Requiere userId en el body (por ahora sin auth completo).
 *
 * PAD-188
 */
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  let userId: string | undefined;

  try {
    const body = await request.json();
    userId = body.userId;
  } catch {
    return NextResponse.json({ error: 'Body inválido' }, { status: 400 });
  }

  if (!userId) {
    return NextResponse.json({ error: 'userId requerido' }, { status: 400 });
  }

  const newToken = randomUUID();

  const { error } = await supabase
    .from('users')
    .update({ calendar_token: newToken })
    .eq('id', userId);

  if (error) {
    return NextResponse.json({ error: 'Error al regenerar token' }, { status: 500 });
  }

  return NextResponse.json({ calendar_token: newToken });
}
