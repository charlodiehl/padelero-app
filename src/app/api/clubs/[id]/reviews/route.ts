import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

function getSupabaseUser(token: string) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ).auth.getUser(token)
}

// GET /api/clubs/:id/reviews?page=1&limit=10&sort=recent|highest|lowest
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseAdmin()
  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '10'), 50)
  const sort = searchParams.get('sort') ?? 'recent'
  const offset = (page - 1) * limit

  const orderMap: Record<string, { column: string; ascending: boolean }> = {
    recent: { column: 'created_at', ascending: false },
    highest: { column: 'rating', ascending: false },
    lowest: { column: 'rating', ascending: true },
  }
  const order = orderMap[sort] ?? orderMap.recent

  const { data, error, count } = await supabase
    .from('club_reviews')
    .select(
      `id, rating, titulo, cuerpo, aspectos,
       respuesta_club, respuesta_at, created_at,
       jugador_id, users!jugador_id ( email )`,
      { count: 'exact' }
    )
    .eq('club_id', params.id)
    .eq('estado', 'published')
    .order(order.column, { ascending: order.ascending })
    .range(offset, offset + limit - 1)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    reviews: data,
    pagination: {
      page,
      limit,
      total: count ?? 0,
      totalPages: Math.ceil((count ?? 0) / limit),
    },
  })
}

// POST /api/clubs/:id/reviews — crear nueva reseña (requiere auth)
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseAdmin()

  const authHeader = req.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  const { data: { user }, error: authError } = await getSupabaseUser(authHeader.slice(7))
  if (authError || !user) {
    return NextResponse.json({ error: 'Token inválido' }, { status: 401 })
  }

  const body = await req.json()
  const { reserva_id, rating, titulo, cuerpo, aspectos } = body

  if (!reserva_id || !rating || !cuerpo) {
    return NextResponse.json(
      { error: 'Faltan campos requeridos: reserva_id, rating, cuerpo' },
      { status: 400 }
    )
  }
  if (rating < 1 || rating > 5) {
    return NextResponse.json({ error: 'Rating debe ser entre 1 y 5' }, { status: 400 })
  }

  // Validar que la reserva existe, pertenece al usuario y al club
  const { data: reserva, error: resError } = await supabase
    .from('reservas')
    .select('id, club_id, usuario_id, estado')
    .eq('id', reserva_id)
    .eq('usuario_id', user.id)
    .eq('club_id', params.id)
    .single()

  if (resError || !reserva) {
    return NextResponse.json(
      { error: 'Reserva no encontrada o no pertenece a este usuario/club' },
      { status: 400 }
    )
  }

  const estadosValidos = ['completada', 'confirmed', 'done']
  if (!estadosValidos.includes(reserva.estado)) {
    return NextResponse.json(
      { error: 'Solo podés reseñar clubes donde completaste una reserva' },
      { status: 400 }
    )
  }

  const { data: review, error: insertError } = await supabase
    .from('club_reviews')
    .insert({
      club_id: params.id,
      jugador_id: user.id,
      reserva_id,
      rating,
      titulo: titulo ?? null,
      cuerpo,
      aspectos: aspectos ?? {},
    })
    .select()
    .single()

  if (insertError) {
    if (insertError.code === '23505') {
      return NextResponse.json(
        { error: 'Ya tenés una reseña para este club. Podés editarla.' },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: insertError.message }, { status: 500 })
  }

  return NextResponse.json({ review }, { status: 201 })
}
