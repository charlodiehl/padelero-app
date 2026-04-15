import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { WeeklyReport } from '@/types/reports'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// GET /api/clubs/:id/reports/:reportId/pdf — descarga el PDF del reporte
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string; reportId: string } }
) {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('weekly_reports')
    .select('*')
    .eq('id', params.reportId)
    .eq('club_id', params.id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Reporte no encontrado' }, { status: 404 })
  }

  const report = data as WeeklyReport

  // Importar dinámicamente para evitar problemas de webpack con @react-pdf/renderer
  const { renderToBuffer } = await import('@react-pdf/renderer')
  const React = await import('react')
  const { WeeklyReportPDF } = await import('@/lib/reports/pdf')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfBuffer = await renderToBuffer(
    React.default.createElement(WeeklyReportPDF as any, {
      report,
      clubNombre: `Club ${params.id.slice(0, 8)}`,
    }) as any
  )

  const filename = `reporte-semanal-${report.semana_inicio}.pdf`

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdfBuffer.byteLength.toString(),
    },
  })
}
