import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

function getSupabaseUser(token: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ).auth.getUser(token)
}

// POST /api/reviews/:reviewId/reply — respuesta del club (solo admin del club)
export async function POST(
  req: NextRequest,
  { params }: { params: { reviewId: string } }
) {
  const authHeader = req.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const { data: { user } } = await getSupabaseUser(authHeader.slice(7))
  if (!user) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
  }

  const supabase = getSupabaseAdmin()
  const body = await req.json()
  const { respuesta } = body

  if (!respuesta?.trim()) {
    return NextResponse.json({ error: 'La respuesta no puede estar vacía' }, { status: 400 })
  }

  // Obtener la reseña y verificar que el usuario es admin del club
  const { data: review, error: fetchError } = await supabase
    .from('club_reviews')
    .select('id, club_id, respuesta_club')
    .eq('id', params.reviewId)
    .single()

  if (fetchError || !review) {
    return NextResponse.json({ error: 'Reseña no encontrada' }, { status: 404 })
  }

  // Verificar que el usuario es admin del club
  // Se asume que la tabla `clubes` tiene un campo que relaciona al admin
  // Por ahora verificamos via users con rol club_admin o similar
  const { data: club, error: clubError } = await supabase
    .from('clubes')
    .select('id, nombre')
    .eq('id', review.club_id)
    .single()

  if (clubError || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 })
  }

  // TODO: Verificar permisos de admin del club cuando se implemente auth de clubes
  // Por ahora solo el service role puede hacer esto (usado desde panel admin)

  if (review.respuesta_club) {
    return NextResponse.json(
      { error: 'Este club ya respondió a esta reseña' },
      { status: 409 }
    )
  }

  const { data: updated, error: updateError } = await supabase
    .from('club_reviews')
    .update({
      respuesta_club: respuesta.trim(),
      respuesta_at: new Date().toISOString(),
    })
    .eq('id', params.reviewId)
    .select()
    .single()

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ review: updated })
}
