import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

// POST /api/party-posts/:id/accept/:userId — el creador acepta a un jugador
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; userId: string } }
) {
  const supabase = getSupabaseAdmin()
  const { id: postId, userId } = params

  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }
  const token = authHeader.slice(7)
  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  // Solo el creador puede aceptar
  const { data: post, error: postError } = await supabase
    .from('party_posts')
    .select('*')
    .eq('id', postId)
    .single()

  if (postError || !post) {
    return Response.json({ error: 'Publicación no encontrada' }, { status: 404 })
  }
  if (post.creador_id !== user.id) {
    return Response.json({ error: 'Solo el creador puede aceptar jugadores' }, { status: 403 })
  }
  if (post.estado !== 'open') {
    return Response.json({ error: 'La publicación no está abierta' }, { status: 400 })
  }

  // Actualizar el join a accepted
  const { error: joinError } = await supabase
    .from('party_joins')
    .update({ estado: 'accepted' })
    .eq('post_id', postId)
    .eq('jugador_id', userId)
    .eq('estado', 'pending')

  if (joinError) {
    return Response.json({ error: joinError.message }, { status: 500 })
  }

  // Actualizar jugadores_actuales del post
  const nuevosJugadores = [...post.jugadores_actuales, userId]
  const nuevoEstado = nuevosJugadores.length >= post.jugadores_necesarios + 1 ? 'full' : 'open'

  const { error: postUpdateError } = await supabase
    .from('party_posts')
    .update({
      jugadores_actuales: nuevosJugadores,
      estado: nuevoEstado,
    })
    .eq('id', postId)

  if (postUpdateError) {
    return Response.json({ error: postUpdateError.message }, { status: 500 })
  }

  // TODO: notificación al jugador aceptado (F23/F3)
  // TODO: si nuevoEstado === 'full' → notificar a todos

  return Response.json({ ok: true, estado: nuevoEstado })
}
