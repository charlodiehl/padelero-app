// PAD-200: GET /api/clubs/:id/imports
// Historial de imports con stats

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('import_jobs')
    .select('id, estado, total_filas, filas_ok, filas_error, archivo_nombre, created_at, completed_at')
    .eq('club_id', params.id)
    .order('created_at', { ascending: false })
    .limit(20)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ imports: data })
}
