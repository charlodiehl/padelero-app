import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { subscription, usuarioId } = body as {
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
    usuarioId: string;
  };

  if (!subscription?.endpoint || !usuarioId) {
    return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 });
  }

  const supabase = createServerClient();
  const userAgent = req.headers.get('user-agent') ?? undefined;

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      usuario_id: usuarioId,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
      user_agent: userAgent,
      activa: true,
    },
    { onConflict: 'usuario_id,endpoint' }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
