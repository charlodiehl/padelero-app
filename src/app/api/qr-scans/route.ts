import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);

  if (!body?.cancha_id || !body?.club_id) {
    return NextResponse.json(
      { error: 'cancha_id y club_id son requeridos' },
      { status: 400 }
    );
  }

  const { error } = await supabaseAdmin.from('qr_scans').insert({
    cancha_id: body.cancha_id,
    club_id: body.club_id,
    user_agent: req.headers.get('user-agent') ?? null,
    converted: false,
  });

  if (error) {
    console.error('[qr-scans] insert error:', error);
    return NextResponse.json({ error: 'Error al registrar scan' }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}

// Marcar scan como convertido (llamado tras registro/reserva desde la landing del QR)
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);

  if (!body?.cancha_id) {
    return NextResponse.json({ error: 'cancha_id requerido' }, { status: 400 });
  }

  // Marcar el scan más reciente de esta cancha como convertido
  const { data: scan } = await supabaseAdmin
    .from('qr_scans')
    .select('id')
    .eq('cancha_id', body.cancha_id)
    .eq('converted', false)
    .order('scanned_at', { ascending: false })
    .limit(1)
    .single();

  if (scan) {
    await supabaseAdmin
      .from('qr_scans')
      .update({ converted: true })
      .eq('id', scan.id);
  }

  return NextResponse.json({ ok: true });
}
