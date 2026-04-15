import { NextRequest, NextResponse } from 'next/server'
import { generateWeeklyReport } from '@/lib/reports/generate'

export const runtime = 'nodejs'

// POST /api/clubs/:id/reports/generate — genera un reporte para un rango de fechas
// Body: { fechaInicio: "YYYY-MM-DD", fechaFin: "YYYY-MM-DD" }
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const body = await req.json().catch(() => ({}))
  const { fechaInicio, fechaFin } = body

  if (!fechaInicio || !fechaFin) {
    return NextResponse.json(
      { error: 'fechaInicio y fechaFin son requeridos (formato YYYY-MM-DD)' },
      { status: 400 }
    )
  }

  const inicio = new Date(fechaInicio)
  const fin = new Date(fechaFin)

  if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) {
    return NextResponse.json({ error: 'Fechas inválidas' }, { status: 400 })
  }

  if (fin < inicio) {
    return NextResponse.json({ error: 'fechaFin debe ser mayor que fechaInicio' }, { status: 400 })
  }

  const report = await generateWeeklyReport(params.id, inicio, fin)

  return NextResponse.json({ report }, { status: 201 })
}
