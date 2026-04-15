import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export const runtime = 'nodejs'

// GET /api/clubs/:id/reports/:reportId — reporte específico completo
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

  if (error) {
    return NextResponse.json({ error: 'Reporte no encontrado' }, { status: 404 })
  }

  return NextResponse.json({ report: data })
}
