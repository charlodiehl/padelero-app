import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET /api/clubs/:clubId/recurring-bookings
// Vista del club con todos los turnos fijos activos para detectar conflictos
export async function GET(req: NextRequest, { params }: { params: { clubId: string } }) {
  const supabase = createServerClient()

  const { data, error } = await supabase
    .from('turnos_fijos')
    .select(`
      *,
      canchas (id, nombre, numero, tipo, superficie)
    `)
    .eq('club_id', params.clubId)
    .neq('estado', 'cancelled')
    .order('dia_semana', { ascending: true })
    .order('hora_inicio', { ascending: true })

  if (error) {
    console.error('Error obteniendo turnos fijos del club:', error)
    return NextResponse.json({ error: 'Error al obtener los turnos fijos' }, { status: 500 })
  }

  // Agrupar por cancha para facilitar la detección de conflictos
  const porCancha: Record<string, typeof data> = {}
  for (const tf of data ?? []) {
    const canchaId = tf.cancha_id as string
    if (!porCancha[canchaId]) porCancha[canchaId] = []
    porCancha[canchaId]!.push(tf)
  }

  return NextResponse.json({ data, porCancha })
}
