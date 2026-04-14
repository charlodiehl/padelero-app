import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

const DEFAULT_CONFIG = {
  modo: 'flotante',
  color_primario: '#FFD700',
  texto_boton: 'Reservar cancha',
  posicion: 'bottom-right',
};

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { data } = await supabaseAdmin
    .from('club_widget_configs')
    .select('widget_config, widget_enabled')
    .eq('club_slug', params.slug)
    .single();

  if (!data || !data.widget_enabled) {
    return NextResponse.json(DEFAULT_CONFIG, {
      headers: { 'Cache-Control': 'public, max-age=300' },
    });
  }

  return NextResponse.json(
    { ...DEFAULT_CONFIG, ...data.widget_config },
    { headers: { 'Cache-Control': 'public, max-age=300' } }
  );
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const body = await req.json();
  const { club_id, widget_enabled, widget_config } = body;

  if (!club_id) {
    return NextResponse.json({ error: 'club_id requerido' }, { status: 400 });
  }

  const { error } = await supabaseAdmin
    .from('club_widget_configs')
    .upsert({
      club_id,
      club_slug: params.slug,
      widget_enabled: widget_enabled ?? true,
      widget_config: { ...DEFAULT_CONFIG, ...widget_config },
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
