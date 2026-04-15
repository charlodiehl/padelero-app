// PAD-200: GET /api/clubs/:id/imports/:jobId
// Estado y errores de un import específico

import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string; jobId: string } }
) {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('import_jobs')
    .select('*')
    .eq('id', params.jobId)
    .eq('club_id', params.id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Import no encontrado' }, { status: 404 })
  }

  return NextResponse.json({ job: data })
}
