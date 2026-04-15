import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { CreatePricingRuleInput } from '@/types/pricing';

interface RouteContext {
  params: { canchaId: string };
}

// GET /api/canchas/:canchaId/pricing-rules
export async function GET(req: NextRequest, { params }: RouteContext) {
  const supabase = createServerClient();
  const { canchaId } = params;

  const { data, error } = await supabase
    .from('pricing_rules')
    .select('*')
    .eq('cancha_id', canchaId)
    .order('prioridad', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

// POST /api/canchas/:canchaId/pricing-rules
export async function POST(req: NextRequest, { params }: RouteContext) {
  const supabase = createServerClient();
  const { canchaId } = params;
  const body: CreatePricingRuleInput = await req.json();

  const { data, error } = await supabase
    .from('pricing_rules')
    .insert({ ...body, cancha_id: canchaId })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data, { status: 201 });
}
