import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

// DELETE /api/party-posts/:id/leave — abandonar un partido
export async function DELETE(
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

  const { data: post, error: postError } = await supabase
    .from('party_posts')
    .select('*')
    .eq('id', postId)
    .single()

  if (postError || !post) {
    return Response.json({ error: 'Publicación no encontrada' }, { status: 404 })
  }
  if (post.creador_id === user.id) {
    return Response.json({ error: 'El creador no puede abandonar. Cancelá la publicación.' }, { status: 400 })
  }

  // Eliminar join
  await supabase
    .from('party_joins')
    .delete()
    .eq('post_id', postId)
    .eq('jugador_id', user.id)

  // Sacar de jugadores_actuales si estaba aceptado
  const nuevosJugadores = post.jugadores_actuales.filter((id: string) => id !== user.id)
  const nuevoEstado = post.estado === 'full' ? 'open' : post.estado

  await supabase
    .from('party_posts')
    .update({ jugadores_actuales: nuevosJugadores, estado: nuevoEstado })
    .eq('id', postId)

  return Response.json({ ok: true })
}
