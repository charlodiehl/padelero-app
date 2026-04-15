import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export async function DELETE(req: NextRequest) {
  const body = await req.json();
  const { endpoint, usuarioId } = body as { endpoint: string; usuarioId: string };

  if (!endpoint || !usuarioId) {
    return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 });
  }

  const supabase = createServerClient();
  const { error } = await supabase
    .from('push_subscriptions')
    .update({ activa: false })
    .eq('usuario_id', usuarioId)
    .eq('endpoint', endpoint);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
