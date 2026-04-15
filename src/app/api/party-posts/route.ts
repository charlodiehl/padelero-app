import { NextRequest } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { CreatePartyPostPayload } from '@/types/party'

// GET /api/party-posts?ciudad=X&fecha=Y&nivel=Z&page=N
export async function GET(request: NextRequest) {
  const supabase = getSupabaseAdmin()
  const { searchParams } = new URL(request.url)

  const ciudad = searchParams.get('ciudad')
  const fecha = searchParams.get('fecha')
  const nivel = searchParams.get('nivel') ? parseInt(searchParams.get('nivel')!) : null
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 20
  const offset = (page - 1) * limit

  let query = supabase
    .from('party_posts_with_players')
    .select('*')
    .in('estado', ['open', 'full'])
    .gt('expira_at', new Date().toISOString())
    .order('fecha', { ascending: true })
    .order('hora_inicio', { ascending: true })
    .range(offset, offset + limit - 1)

  if (ciudad) {
    query = query.ilike('ciudad', `%${ciudad}%`)
  }
  if (fecha) {
    query = query.eq('fecha', fecha)
  }
  if (nivel !== null) {
    query = query
      .or(`nivel_elo_min.is.null,nivel_elo_min.lte.${nivel}`)
      .or(`nivel_elo_max.is.null,nivel_elo_max.gte.${nivel}`)
  }

  const { data, error } = await query

  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }

  return Response.json({ data, page, limit })
}

// POST /api/party-posts — crear publicación
export async function POST(request: NextRequest) {
  const supabase = getSupabaseAdmin()

  // Obtener user del header Authorization (Bearer token)
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }
  const token = authHeader.slice(7)
  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) {
    return Response.json({ error: 'No autorizado' }, { status: 401 })
  }

  const body: CreatePartyPostPayload = await request.json()

  // Validaciones básicas
  if (!body.ciudad || !body.fecha || !body.hora_inicio || !body.hora_fin || !body.jugadores_necesarios) {
    return Response.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }
  if (![1, 2, 3].includes(body.jugadores_necesarios)) {
    return Response.json({ error: 'jugadores_necesarios debe ser 1, 2 o 3' }, { status: 400 })
  }

  // expira_at = día del partido + hora_fin (para que se auto-archive)
  const expira_at = new Date(`${body.fecha}T${body.hora_fin}:00`).toISOString()

  const { data, error } = await supabase
    .from('party_posts')
    .insert({
      creador_id: user.id,
      club_id: body.club_id || null,
      ciudad: body.ciudad,
      zona: body.zona || null,
      fecha: body.fecha,
      hora_inicio: body.hora_inicio,
      hora_fin: body.hora_fin,
      nivel_elo_min: body.nivel_elo_min || null,
      nivel_elo_max: body.nivel_elo_max || null,
      jugadores_necesarios: body.jugadores_necesarios,
      jugadores_actuales: [user.id],
      reserva_id: body.reserva_id || null,
      aprobacion_manual: body.aprobacion_manual ?? false,
      mensaje: body.mensaje || null,
      expira_at,
    })
    .select()
    .single()

  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }

  return Response.json({ data }, { status: 201 })
}
