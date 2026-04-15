import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

// GET /api/party-posts/my — mis publicaciones activas y partidos en los que me sumé
export async function GET(request: NextRequest) {
  const supabase = getSupabaseAdmin()

  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }
  const token = authHeader.slice(7)
  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  // Mis publicaciones
  const { data: misPublicaciones, error: e1 } = await supabase
    .from('party_posts_with_players')
    .select('*')
    .eq('creador_id', user.id)
    .in('estado', ['open', 'full', 'cancelled', 'played'])
    .order('fecha', { ascending: false })
    .limit(20)

  if (e1) return Response.json({ error: e1.message }, { status: 500 })

  // Partidos en los que me sumé (aceptado)
  const { data: joins, error: e2 } = await supabase
    .from('party_joins')
    .select('post_id')
    .eq('jugador_id', user.id)
    .eq('estado', 'accepted')

  if (e2) return Response.json({ error: e2.message }, { status: 500 })

  const joinedPostIds = (joins || []).map((j: { post_id: string }) => j.post_id)

  let partidosSumado: unknown[] = []
  if (joinedPostIds.length > 0) {
    const { data: sumados, error: e3 } = await supabase
      .from('party_posts_with_players')
      .select('*')
      .in('id', joinedPostIds)
      .order('fecha', { ascending: false })
      .limit(20)

    if (e3) return Response.json({ error: e3.message }, { status: 500 })
    partidosSumado = sumados || []
  }

  return Response.json({
    mis_publicaciones: misPublicaciones || [],
    partidos_sumado: partidosSumado,
  })
}
