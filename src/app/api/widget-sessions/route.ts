import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/widget-sessions — Registrar una sesión de widget
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.club_slug || !body?.session_id) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  // Obtener club_id a partir del slug
  const { data: config } = await supabaseAdmin
    .from('club_widget_configs')
    .select('club_id')
    .eq('club_slug', body.club_slug)
    .single();

  const clubId = config?.club_id ?? body.club_slug; // fallback al slug si no hay config

  // Upsert: si ya existe la sesión no duplicar
  const { error } = await supabaseAdmin
    .from('widget_sessions')
    .upsert(
      {
        club_id: clubId,
        session_id: body.session_id,
        referrer_url: body.referrer_url ?? null,
        converted: false,
      },
      { onConflict: 'session_id,club_id', ignoreDuplicates: true }
    );

  if (error) {
    // No fallar en silencio para analytics — loguear pero retornar ok
    console.error('[widget-sessions] Error al insertar sesión:', error.message);
  }

  return NextResponse.json({ ok: true });
}

// PATCH /api/widget-sessions — Marcar sesión como convertida
export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body?.session_id) {
    return NextResponse.json({ error: 'session_id requerido' }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from('widget_sessions')
    .update({ converted: true, cancha_id: body.cancha_id ?? null })
    .eq('session_id', body.session_id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
