import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/panel/[slug]/memberships
// Returns: plans list + members with active passes
export async function GET(
  _request: Request,
  { params }: { params: { slug: string } }
) {
  const { data: club, error: clubError } = await supabaseAdmin
    .from('clubes')
    .select('id, nombre')
    .eq('slug', params.slug)
    .single();

  if (clubError || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
  }

  const [plansRes, passesRes] = await Promise.all([
    supabaseAdmin
      .from('membership_plans')
      .select('*')
      .eq('club_id', club.id)
      .order('created_at', { ascending: false }),
    supabaseAdmin
      .from('member_passes')
      .select('id, user_id, plan_id, sessions_remaining, expires_at, status, purchased_at, membership_plans(name, sessions)')
      .eq('club_id', club.id)
      .eq('status', 'active')
      .order('purchased_at', { ascending: false }),
  ]);

  return NextResponse.json({
    club: { id: club.id, nombre: club.nombre },
    plans: plansRes.data ?? [],
    activePasses: passesRes.data ?? [],
  });
}

// POST /api/panel/[slug]/memberships
// Body: { name, sessions, price_cents, duration_days }
export async function POST(
  request: Request,
  { params }: { params: { slug: string } }
) {
  const body = await request.json();
  const { name, sessions, price_cents, duration_days = 30 } = body;

  if (!name || !sessions || price_cents == null) {
    return NextResponse.json(
      { error: 'Faltan campos requeridos: name, sessions, price_cents' },
      { status: 400 }
    );
  }

  const { data: club, error: clubError } = await supabaseAdmin
    .from('clubes')
    .select('id')
    .eq('slug', params.slug)
    .single();

  if (clubError || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
  }

  const { data: plan, error } = await supabaseAdmin
    .from('membership_plans')
    .insert({
      club_id: club.id,
      name,
      sessions: Number(sessions),
      price_cents: Number(price_cents),
      duration_days: Number(duration_days),
      active: true,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ plan }, { status: 201 });
}
