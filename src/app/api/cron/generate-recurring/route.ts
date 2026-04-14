import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

// POST /api/cron/generate-recurring
// Ejecutado cada domingo a las 02:00 UTC (= 23:00 ART) vía Vercel Cron
// Genera las instancias de reservas para la semana siguiente
export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServerClient()

  // Calcular la semana siguiente (lunes a domingo)
  const hoy = new Date()
  const proximoLunes = new Date(hoy)
  const diasParaLunes = (8 - hoy.getDay()) % 7 || 7
  proximoLunes.setDate(hoy.getDate() + diasParaLunes)
  proximoLunes.setHours(0, 0, 0, 0)

  const proximoDomingo = new Date(proximoLunes)
  proximoDomingo.setDate(proximoLunes.getDate() + 6)

  const semanaHasta = proximoDomingo.toISOString().split('T')[0]!
  const semanaDesde = proximoLunes.toISOString().split('T')[0]!

  // Obtener todos los turnos fijos activos cuya fecha_inicio ya comenzó
  const { data: turnos, error: fetchError } = await supabase
    .from('turnos_fijos')
    .select('*')
    .eq('estado', 'active')
    .lte('fecha_inicio', semanaHasta)

  if (fetchError) {
    console.error('Error obteniendo turnos fijos:', fetchError)
    return NextResponse.json({ error: 'Error al obtener turnos fijos' }, { status: 500 })
  }

  let generadas = 0
  let omitidas = 0
  const errores: string[] = []

  for (const turno of turnos ?? []) {
    // Calcular la fecha de la semana próxima para el día_semana de este turno
    const fechaInstancia = new Date(proximoLunes)
    if (turno.dia_semana === 0) {
      // domingo = último día de la semana
      fechaInstancia.setDate(proximoLunes.getDate() + 6)
    } else {
      fechaInstancia.setDate(proximoLunes.getDate() + turno.dia_semana - 1)
    }
    const fechaStr = fechaInstancia.toISOString().split('T')[0]!

    // Verificar si ya pasó la fecha_fin de la recurrencia
    if (turno.fecha_fin && fechaStr > turno.fecha_fin) {
      omitidas++
      continue
    }

    // Verificar si hay una excepción para esta fecha
    const { data: excepcion } = await supabase
      .from('turnos_fijos_excepciones')
      .select('id')
      .eq('turno_fijo_id', turno.id)
      .eq('fecha', fechaStr)
      .maybeSingle()

    if (excepcion) {
      omitidas++
      continue
    }

    // Verificar si ya existe una reserva generada para este slot
    const { data: existente } = await supabase
      .from('reservas')
      .select('id')
      .eq('turno_fijo_id', turno.id)
      .eq('fecha', fechaStr)
      .maybeSingle()

    if (existente) {
      omitidas++
      continue
    }

    // Generar la reserva instancia
    const { error: insertError } = await supabase
      .from('reservas')
      .insert({
        club_id: turno.club_id,
        cancha_id: turno.cancha_id,
        usuario_id: turno.usuario_id,
        fecha: fechaStr,
        hora_inicio: turno.hora_inicio,
        hora_fin: turno.hora_fin ?? turno.hora_inicio, // fallback si hora_fin es null
        precio_total: turno.precio_por_sesion ?? 0,
        comision_plataforma: 0,
        comision_porcentaje: 0,
        estado: 'confirmada',
        metodo_pago: 'pago_en_club',
        tipo: 'normal',
        turno_fijo_id: turno.id,
      })

    if (insertError) {
      const msg = `turno ${turno.id} (${DIAS_SEMANA[turno.dia_semana]} ${turno.hora_inicio}): ${insertError.message}`
      console.error('Error generando instancia:', msg)
      errores.push(msg)
    } else {
      generadas++
    }
  }

  console.log(`[cron generate-recurring] semana ${semanaDesde}→${semanaHasta}: ${generadas} generadas, ${omitidas} omitidas, ${errores.length} errores`)

  return NextResponse.json({
    ok: true,
    semana: `${semanaDesde} al ${semanaHasta}`,
    generadas,
    omitidas,
    errores: errores.length > 0 ? errores : undefined,
  })
}
