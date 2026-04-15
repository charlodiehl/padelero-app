import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export const runtime = 'nodejs'

// GET /api/clubs/:id/reports — lista de reportes históricos del club
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('weekly_reports')
    .select('id, club_id, semana_inicio, semana_fin, pdf_url, enviado_at, created_at, datos->resumen')
    .eq('club_id', params.id)
    .order('semana_inicio', { ascending: false })
    .limit(52) // máximo 1 año de reportes

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ reports: data })
}
