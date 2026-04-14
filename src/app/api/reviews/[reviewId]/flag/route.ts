import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

function getSupabaseUser(token: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ).auth.getUser(token)
}

// POST /api/reviews/:reviewId/flag — reportar reseña inapropiada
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

  const { data: review, error: fetchError } = await supabase
    .from('club_reviews')
    .select('id, estado, jugador_id')
    .eq('id', params.reviewId)
    .single()

  if (fetchError || !review) {
    return NextResponse.json({ error: 'Reseña no encontrada' }, { status: 404 })
  }

  if (review.jugador_id === user.id) {
    return NextResponse.json({ error: 'No podés reportar tu propia reseña' }, { status: 400 })
  }

  if (review.estado !== 'published') {
    return NextResponse.json({ error: 'Esta reseña ya fue reportada o removida' }, { status: 400 })
  }

  const { error: updateError } = await supabase
    .from('club_reviews')
    .update({ estado: 'flagged' })
    .eq('id', params.reviewId)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ message: 'Reseña reportada. La revisaremos pronto.' })
}
