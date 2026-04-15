import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

// POST /api/party-posts/:id/close — el creador cierra la publicación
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

  const { data: post, error: postError } = await supabase
    .from('party_posts')
    .select('creador_id, estado')
    .eq('id', postId)
    .single()

  if (postError || !post) {
    return Response.json({ error: 'Publicación no encontrada' }, { status: 404 })
  }
  if (post.creador_id !== user.id) {
    return Response.json({ error: 'Solo el creador puede cerrar la publicación' }, { status: 403 })
  }
  if (!['open', 'full'].includes(post.estado)) {
    return Response.json({ error: 'La publicación ya está cerrada' }, { status: 400 })
  }

  const body = await request.json().catch(() => ({}))
  const nuevoEstado = body.cancelar ? 'cancelled' : 'full'

  const { error } = await supabase
    .from('party_posts')
    .update({ estado: nuevoEstado })
    .eq('id', postId)

  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }

  return Response.json({ ok: true, estado: nuevoEstado })
}
