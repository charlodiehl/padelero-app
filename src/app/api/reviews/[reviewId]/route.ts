import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

function getSupabaseUser(token: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ).auth.getUser(token)
}

async function getAuthUser(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  const { data: { user } } = await getSupabaseUser(authHeader.slice(7))
  return user
}

// PATCH /api/reviews/:reviewId — editar propia reseña o respuesta del club
export async function PATCH(
  req: NextRequest,
  { params }: { params: { reviewId: string } }
) {
  const user = await getAuthUser(req)
  if (!user) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const supabase = getSupabaseAdmin()
  const body = await req.json()

  // Obtener la reseña
  const { data: review, error: fetchError } = await supabase
    .from('club_reviews')
    .select('id, jugador_id, club_id')
    .eq('id', params.reviewId)
    .single()

  if (fetchError || !review) {
    return NextResponse.json({ error: 'Reseña no encontrada' }, { status: 404 })
  }

  // Solo el autor puede editar su reseña (campos de usuario)
  if (review.jugador_id !== user.id) {
    return NextResponse.json({ error: 'Solo podés editar tu propia reseña' }, { status: 403 })
  }

  const allowedFields: Record<string, unknown> = {}
  if (body.rating !== undefined) allowedFields.rating = body.rating
  if (body.titulo !== undefined) allowedFields.titulo = body.titulo
  if (body.cuerpo !== undefined) allowedFields.cuerpo = body.cuerpo
  if (body.aspectos !== undefined) allowedFields.aspectos = body.aspectos

  const { data: updated, error: updateError } = await supabase
    .from('club_reviews')
    .update(allowedFields)
    .eq('id', params.reviewId)
    .select()
    .single()

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ review: updated })
}
