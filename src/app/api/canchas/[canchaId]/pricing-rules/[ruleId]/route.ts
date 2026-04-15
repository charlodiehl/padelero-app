import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

interface RouteContext {
  params: { canchaId: string; ruleId: string };
}

// PATCH /api/canchas/:canchaId/pricing-rules/:ruleId
export async function PATCH(req: NextRequest, { params }: RouteContext) {
  const supabase = createServerClient();
  const { canchaId, ruleId } = params;
  const body = await req.json();

  const { data, error } = await supabase
    .from('pricing_rules')
    .update(body)
    .eq('id', ruleId)
    .eq('cancha_id', canchaId)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: 'Regla no encontrada' }, { status: 404 });
  }
  return NextResponse.json(data);
}

// DELETE /api/canchas/:canchaId/pricing-rules/:ruleId
export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const supabase = createServerClient();
  const { canchaId, ruleId } = params;

  const { error } = await supabase
    .from('pricing_rules')
    .delete()
    .eq('id', ruleId)
    .eq('cancha_id', canchaId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return new NextResponse(null, { status: 204 });
}
