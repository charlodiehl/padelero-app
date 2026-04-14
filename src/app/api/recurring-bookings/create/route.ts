import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// POST /api/recurring-bookings/create
// Crea un turno fijo semanal en la tabla turnos_fijos, validando disponibilidad del slot
export async function POST(req: NextRequest) {
  const supabase = createServerClient()

  const body = await req.json()
  const {
    club_id,
    cancha_id,
    usuario_id,
    dia_semana,
    hora_inicio,
    hora_fin,
    fecha_inicio,
    fecha_fin,
    precio_por_sesion,
    cliente_nombre,
    cliente_telefono,
    notas,
  } = body

  if (!club_id || !cancha_id) {
    return NextResponse.json({ error: 'club_id y cancha_id son requeridos' }, { status: 400 })
  }
  if (dia_semana === undefined || dia_semana === null || dia_semana < 0 || dia_semana > 6) {
    return NextResponse.json({ error: 'dia_semana debe estar entre 0 (domingo) y 6 (sábado)' }, { status: 400 })
  }
  if (!hora_inicio || !hora_fin) {
    return NextResponse.json({ error: 'hora_inicio y hora_fin son requeridos' }, { status: 400 })
  }

  // Verificar que no exista ya un turno fijo activo para el mismo slot
  const { data: conflicto } = await supabase
    .from('turnos_fijos')
    .select('id')
    .eq('cancha_id', cancha_id)
    .eq('dia_semana', dia_semana)
    .eq('hora_inicio', hora_inicio)
    .in('estado', ['active', 'paused'])
    .maybeSingle()

  if (conflicto) {
    return NextResponse.json(
      { error: 'Ya existe un turno fijo activo para ese horario en esta cancha' },
      { status: 409 }
    )
  }

  const { data, error } = await supabase
    .from('turnos_fijos')
    .insert({
      club_id,
      cancha_id,
      usuario_id: usuario_id ?? null,
      dia_semana,
      hora_inicio,
      hora_fin,
      fecha_inicio: fecha_inicio ?? new Date().toISOString().split('T')[0],
      fecha_fin: fecha_fin ?? null,
      precio_por_sesion: precio_por_sesion ?? null,
      cliente_nombre: cliente_nombre ?? null,
      cliente_telefono: cliente_telefono ?? null,
      notas: notas ?? null,
      activo: true,
      estado: 'active',
    })
    .select()
    .single()

  if (error) {
    console.error('Error creando turno fijo:', error)
    return NextResponse.json({ error: 'Error al crear el turno fijo' }, { status: 500 })
  }

  return NextResponse.json({ data }, { status: 201 })
}
