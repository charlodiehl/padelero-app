import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/memberships/use-session
// Body: { user_id, club_id }
// Called when creating a reserva: checks if user has an active pass and decrements it.
// Returns: { used: true, pass_id } if a session was consumed, or { used: false } if no pass available.
export async function POST(request: Request) {
  const body = await request.json();
  const { user_id, club_id } = body;

  if (!user_id || !club_id) {
    return NextResponse.json(
      { error: 'Faltan campos requeridos: user_id, club_id' },
      { status: 400 }
    );
  }

  const today = new Date().toISOString().split('T')[0];

  // Find the oldest active pass with remaining sessions (FIFO)
  const { data: passes, error } = await supabaseAdmin
    .from('member_passes')
    .select('id, sessions_remaining, expires_at')
    .eq('user_id', user_id)
    .eq('club_id', club_id)
    .eq('status', 'active')
    .gte('expires_at', today)
    .gt('sessions_remaining', 0)
    .order('expires_at', { ascending: true })
    .limit(1);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!passes || passes.length === 0) {
    return NextResponse.json({ used: false });
  }

  const pass = passes[0];
  const newRemaining = pass.sessions_remaining - 1;
  const newStatus = newRemaining === 0 ? 'depleted' : 'active';

  const { error: updateError } = await supabaseAdmin
    .from('member_passes')
    .update({ sessions_remaining: newRemaining, status: newStatus })
    .eq('id', pass.id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ used: true, pass_id: pass.id, sessions_remaining: newRemaining });
}
