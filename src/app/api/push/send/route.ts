import { NextRequest, NextResponse } from 'next/server';
import { sendPushToUser } from '@/lib/push';

// Ruta interna — protegida por secret header
export async function POST(req: NextRequest) {
  const secret = req.headers.get('x-push-secret');
  if (secret !== process.env.PUSH_INTERNAL_SECRET) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const body = await req.json();
  const { usuarioId, title, bodyText, url, tipo } = body as {
    usuarioId: string;
    title: string;
    bodyText: string;
    url?: string;
    tipo: string;
  };

  if (!usuarioId || !title || !bodyText || !tipo) {
    return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 });
  }

  await sendPushToUser(usuarioId, { title, body: bodyText, url, tipo });

  return NextResponse.json({ ok: true });
}
