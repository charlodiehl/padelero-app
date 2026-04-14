import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET /api/recurring-bookings/my?usuario_id=:id
// Turnos fijos activos/pausados de un jugador
export async function GET(req: NextRequest) {
  const supabase = createServerClient()
  const { searchParams } = new URL(req.url)
  const usuario_id = searchParams.get('usuario_id')

  if (!usuario_id) {
    return NextResponse.json({ error: 'usuario_id es requerido' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('turnos_fijos')
    .select(`
      *,
      canchas (id, nombre, tipo, superficie),
      clubes (id, nombre, direccion)
    `)
    .eq('usuario_id', usuario_id)
    .neq('estado', 'cancelled')
    .order('dia_semana', { ascending: true })
    .order('hora_inicio', { ascending: true })

  if (error) {
    console.error('Error obteniendo turnos fijos:', error)
    return NextResponse.json({ error: 'Error al obtener los turnos fijos' }, { status: 500 })
  }

  return NextResponse.json({ data })
}
