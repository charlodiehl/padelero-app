import { getSupabaseAdmin } from '@/lib/supabase'
import { WeeklyReport, WeeklyReportDatos } from '@/types/reports'

/**
 * Genera el reporte semanal para un club usando la función SQL.
 * Guarda el resultado en la tabla weekly_reports.
 */
export async function generateWeeklyReport(
  clubId: string,
  fechaInicio: Date,
  fechaFin: Date
): Promise<WeeklyReport> {
  const supabase = getSupabaseAdmin()

  const inicio = fechaInicio.toISOString().split('T')[0]
  const fin = fechaFin.toISOString().split('T')[0]

  // Invocar la función SQL
  const { data: reportData, error: fnError } = await supabase.rpc(
    'generate_weekly_report_data',
    {
      p_club_id: clubId,
      p_fecha_inicio: inicio,
      p_fecha_fin: fin,
    }
  )

  if (fnError) {
    throw new Error(`Error generando datos del reporte: ${fnError.message}`)
  }

  // Verificar si ya existe un reporte para este período
  const { data: existing } = await supabase
    .from('weekly_reports')
    .select('id')
    .eq('club_id', clubId)
    .eq('semana_inicio', inicio)
    .eq('semana_fin', fin)
    .single()

  let report: WeeklyReport

  if (existing) {
    // Actualizar el reporte existente
    const { data, error } = await supabase
      .from('weekly_reports')
      .update({ datos: reportData as WeeklyReportDatos })
      .eq('id', existing.id)
      .select()
      .single()

    if (error) throw new Error(`Error actualizando reporte: ${error.message}`)
    report = data as WeeklyReport
  } else {
    // Crear nuevo reporte
    const { data, error } = await supabase
      .from('weekly_reports')
      .insert({
        club_id: clubId,
        semana_inicio: inicio,
        semana_fin: fin,
        datos: reportData as WeeklyReportDatos,
      })
      .select()
      .single()

    if (error) throw new Error(`Error guardando reporte: ${error.message}`)
    report = data as WeeklyReport
  }

  return report
}

/**
 * Devuelve el lunes de la semana anterior y el domingo siguiente.
 */
export function getPreviousWeekRange(): { inicio: Date; fin: Date } {
  const now = new Date()
  const dayOfWeek = now.getDay() // 0=domingo, 1=lunes, ...
  const daysToLastMonday = dayOfWeek === 0 ? 13 : dayOfWeek + 6
  const lastMonday = new Date(now)
  lastMonday.setDate(now.getDate() - daysToLastMonday)
  lastMonday.setHours(0, 0, 0, 0)

  const lastSunday = new Date(lastMonday)
  lastSunday.setDate(lastMonday.getDate() + 6)
  lastSunday.setHours(23, 59, 59, 999)

  return { inicio: lastMonday, fin: lastSunday }
}

/**
 * Obtiene todos los club_ids activos del sistema.
 * Por ahora devuelve todos los clubs que tienen reservas.
 */
export async function getActiveClubbIds(): Promise<string[]> {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('reservas')
    .select('club_id')
    .limit(1000)

  if (error || !data) return []

  const seen = new Set<string>()
  const unique: string[] = []
  for (const r of data as { club_id: string }[]) {
    if (!seen.has(r.club_id)) {
      seen.add(r.club_id)
      unique.push(r.club_id)
    }
  }
  return unique
}
