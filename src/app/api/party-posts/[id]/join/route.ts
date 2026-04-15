import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

// POST /api/party-posts/:id/join — sumarse a un partido
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseAdmin()
  const { id: postId } = params

  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }
  const token = authHeader.slice(7)
  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  // Verificar que el post existe y está abierto
  const { data: post, error: postError } = await supabase
    .from('party_posts')
    .select('*')
    .eq('id', postId)
    .single()

  if (postError || !post) {
    return Response.json({ error: 'Publicación no encontrada' }, { status: 404 })
  }
  if (post.estado !== 'open') {
    return Response.json({ error: 'La publicación no está abierta' }, { status: 400 })
  }
  if (post.creador_id === user.id) {
    return Response.json({ error: 'No podés sumarte a tu propia publicación' }, { status: 400 })
  }
  if (post.jugadores_actuales.includes(user.id)) {
    return Response.json({ error: 'Ya estás en este partido' }, { status: 400 })
  }

  // Si no requiere aprobación manual → aceptado directo
  const estado = post.aprobacion_manual ? 'pending' : 'accepted'

  const { data: join, error: joinError } = await supabase
    .from('party_joins')
    .insert({ post_id: postId, jugador_id: user.id, estado })
    .select()
    .single()

  if (joinError) {
    if (joinError.code === '23505') {
      return Response.json({ error: 'Ya enviaste una solicitud para este partido' }, { status: 409 })
    }
    return Response.json({ error: joinError.message }, { status: 500 })
  }

  // Si aceptado directo → actualizar jugadores_actuales y verificar si se completa
  if (estado === 'accepted') {
    const nuevosJugadores = [...post.jugadores_actuales, user.id]
    const nuevoEstado = nuevosJugadores.length >= post.jugadores_necesarios + 1 ? 'full' : 'open'

    await supabase
      .from('party_posts')
      .update({
        jugadores_actuales: nuevosJugadores,
        estado: nuevoEstado,
      })
      .eq('id', postId)

    // TODO: notificación al creador y a todos si se completó (F23/F3)
  }

  return Response.json({ data: join, estado }, { status: 201 })
}
