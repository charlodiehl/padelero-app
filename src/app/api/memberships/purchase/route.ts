import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/memberships/purchase
// Body: { user_id, plan_id }
// Registers a new member pass for the player and records the sale in caja
export async function POST(request: Request) {
  const body = await request.json();
  const { user_id, plan_id } = body;

  if (!user_id || !plan_id) {
    return NextResponse.json(
      { error: 'Faltan campos requeridos: user_id, plan_id' },
      { status: 400 }
    );
  }

  // Fetch the plan
  const { data: plan, error: planError } = await supabaseAdmin
    .from('membership_plans')
    .select('*')
    .eq('id', plan_id)
    .eq('active', true)
    .single();

  if (planError || !plan) {
    return NextResponse.json({ error: 'Plan no encontrado o inactivo' }, { status: 404 });
  }

  // Calculate expiry
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + plan.duration_days);

  // Create member pass
  const { data: pass, error: passError } = await supabaseAdmin
    .from('member_passes')
    .insert({
      user_id,
      plan_id,
      club_id: plan.club_id,
      sessions_remaining: plan.sessions,
      expires_at: expiresAt.toISOString().split('T')[0],
      status: 'active',
    })
    .select()
    .single();

  if (passError) {
    return NextResponse.json({ error: passError.message }, { status: 500 });
  }

  return NextResponse.json({ pass }, { status: 201 });
}
