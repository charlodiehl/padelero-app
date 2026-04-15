import { NextRequest, NextResponse } from 'next/server'
import { generateWeeklyReport, getPreviousWeekRange, getActiveClubbIds } from '@/lib/reports/generate'
import { sendWeeklyReportEmail } from '@/lib/reports/email'

export const runtime = 'nodejs'

/**
 * GET /api/cron/weekly-reports
 *
 * Cron job que se ejecuta cada lunes a las 08:00 Argentina (UTC-3 → 11:00 UTC).
 * Configurar en vercel.json:
 *   { "crons": [{ "path": "/api/cron/weekly-reports", "schedule": "0 11 * * 1" }] }
 *
 * Protegido por CRON_SECRET en el header Authorization.
 */
export async function GET(req: NextRequest) {
  // Verificar autorización
  const authHeader = req.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { inicio, fin } = getPreviousWeekRange()

  console.log(`[Cron Weekly Reports] Generando reportes para ${inicio.toISOString().split('T')[0]} → ${fin.toISOString().split('T')[0]}`)

  const clubIds = await getActiveClubbIds()

  if (clubIds.length === 0) {
    console.log('[Cron Weekly Reports] No hay clubs activos')
    return NextResponse.json({ message: 'No hay clubs activos', generated: 0 })
  }

  const results = await Promise.allSettled(
    clubIds.map(async (clubId) => {
      const report = await generateWeeklyReport(clubId, inicio, fin)
      // Enviar email al admin del club
      // Por ahora usamos un email genérico; en el futuro se leerá del perfil del club
      const adminEmail = process.env.SUPER_ADMIN_EMAIL ?? 'admin@padelero.com'
      await sendWeeklyReportEmail(report, adminEmail, `Club ${clubId.slice(0, 8)}`)
      return { clubId, reportId: report.id }
    })
  )

  const successful = results.filter(r => r.status === 'fulfilled').length
  const failed = results.filter(r => r.status === 'rejected')

  if (failed.length > 0) {
    console.error('[Cron Weekly Reports] Errores:', failed.map(f => (f as PromiseRejectedResult).reason))
  }

  console.log(`[Cron Weekly Reports] Completado: ${successful}/${clubIds.length} reportes generados`)

  return NextResponse.json({
    message: 'Cron ejecutado',
    generated: successful,
    failed: failed.length,
    periodo: {
      inicio: inicio.toISOString().split('T')[0],
      fin: fin.toISOString().split('T')[0],
    },
  })
}
