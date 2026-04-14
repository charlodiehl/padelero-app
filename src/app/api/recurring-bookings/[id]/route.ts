import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET /api/recurring-bookings/:id
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()

  const { data, error } = await supabase
    .from('turnos_fijos')
    .select(`
      *,
      canchas (id, nombre, tipo, superficie),
      clubes (id, nombre, direccion)
    `)
    .eq('id', params.id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Turno fijo no encontrado' }, { status: 404 })
  }

  return NextResponse.json({ data })
}

// DELETE /api/recurring-bookings/:id?modo=solo_esta_semana|desde_ahora
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()
  const { searchParams } = new URL(req.url)
  const modo = searchParams.get('modo') ?? 'desde_ahora'

  if (modo === 'solo_esta_semana') {
    // Agregar una excepción para la próxima instancia de este turno fijo
    const { data: turno } = await supabase
      .from('turnos_fijos')
      .select('dia_semana')
      .eq('id', params.id)
      .single()

    if (!turno) {
      return NextResponse.json({ error: 'Turno fijo no encontrado' }, { status: 404 })
    }

    // Calcular la próxima fecha del día de semana correspondiente
    const hoy = new Date()
    const diasHastaProximo = (turno.dia_semana - hoy.getDay() + 7) % 7 || 7
    const proximaFecha = new Date(hoy)
    proximaFecha.setDate(hoy.getDate() + diasHastaProximo)
    const fechaStr = proximaFecha.toISOString().split('T')[0]

    const { error: excError } = await supabase
      .from('turnos_fijos_excepciones')
      .insert({
        turno_fijo_id: params.id,
        fecha: fechaStr,
        motivo: 'Cancelado por el jugador para esta semana',
      })

    if (excError) {
      console.error('Error creando excepción:', excError)
      return NextResponse.json({ error: 'Error al cancelar la instancia' }, { status: 500 })
    }

    return NextResponse.json({
      message: `Instancia del ${fechaStr} cancelada (el turno fijo continúa activo)`,
      fecha: fechaStr,
    })
  }

  // modo = 'desde_ahora': cancela el turno fijo completo
  const { error } = await supabase
    .from('turnos_fijos')
    .update({ estado: 'cancelled', activo: false })
    .eq('id', params.id)

  if (error) {
    console.error('Error cancelando turno fijo:', error)
    return NextResponse.json({ error: 'Error al cancelar el turno fijo' }, { status: 500 })
  }

  return NextResponse.json({ message: 'Turno fijo cancelado correctamente' })
}
