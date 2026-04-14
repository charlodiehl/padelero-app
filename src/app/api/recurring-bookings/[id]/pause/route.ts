import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// PATCH /api/recurring-bookings/:id/pause
// Alterna entre activo y pausado
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()

  const { data: current, error: fetchError } = await supabase
    .from('turnos_fijos')
    .select('estado, activo')
    .eq('id', params.id)
    .single()

  if (fetchError || !current) {
    return NextResponse.json({ error: 'Turno fijo no encontrado' }, { status: 404 })
  }

  if (current.estado === 'cancelled') {
    return NextResponse.json({ error: 'No se puede pausar un turno fijo cancelado' }, { status: 400 })
  }

  const nuevoEstado = current.estado === 'paused' ? 'active' : 'paused'
  const nuevoActivo = nuevoEstado === 'active'

  const { data, error } = await supabase
    .from('turnos_fijos')
    .update({ estado: nuevoEstado, activo: nuevoActivo })
    .eq('id', params.id)
    .select()
    .single()

  if (error) {
    console.error('Error actualizando estado:', error)
    return NextResponse.json({ error: 'Error al actualizar el turno fijo' }, { status: 500 })
  }

  return NextResponse.json({
    data,
    message: nuevoEstado === 'paused' ? 'Turno fijo pausado' : 'Turno fijo reactivado',
  })
}
