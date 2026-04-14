import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * POST /api/challenges/[id]/reject
 *
 * El jugador desafiado rechaza el desafío.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id: challengeId } = params;

  let body: { challenged_id: string; motivo?: string } = { challenged_id: '' };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Body JSON inválido' }, { status: 400 });
  }

  const { challenged_id, motivo } = body;
  if (!challenged_id) {
    return NextResponse.json({ error: 'challenged_id es requerido' }, { status: 400 });
  }

  const { data: challenge, error: fetchErr } = await supabaseAdmin
    .from('challenges')
    .select('id, challenged_id, estado')
    .eq('id', challengeId)
    .single();

  if (fetchErr || !challenge) {
    return NextResponse.json({ error: 'Desafío no encontrado' }, { status: 404 });
  }

  if (challenge.challenged_id !== challenged_id) {
    return NextResponse.json({ error: 'No sos el jugador desafiado' }, { status: 403 });
  }

  if (challenge.estado !== 'pending') {
    return NextResponse.json(
      { error: `El desafío ya fue ${challenge.estado}` },
      { status: 409 }
    );
  }

  const updateData: Record<string, unknown> = { estado: 'rejected' };
  if (motivo) updateData.mensaje = motivo;

  const { error: updateErr } = await supabaseAdmin
    .from('challenges')
    .update(updateData)
    .eq('id', challengeId);

  if (updateErr) {
    console.error('[challenges/reject] Error actualizando:', updateErr);
    return NextResponse.json({ error: 'Error rechazando el desafío' }, { status: 500 });
  }

  return NextResponse.json({ message: 'Desafío rechazado', challenge_id: challengeId });
}
