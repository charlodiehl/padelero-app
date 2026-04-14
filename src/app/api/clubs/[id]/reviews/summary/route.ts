import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

// GET /api/clubs/:id/reviews/summary — rating promedio + distribución de estrellas
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const supabase = getSupabaseAdmin()

  const { data, error } = await supabase
    .from('club_rating_summary')
    .select('*')
    .eq('club_id', params.id)
    .maybeSingle()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!data) {
    return NextResponse.json({
      club_id: params.id,
      rating_promedio: 0,
      total_reviews: 0,
      estrellas_5: 0,
      estrellas_4: 0,
      estrellas_3: 0,
      estrellas_2: 0,
      estrellas_1: 0,
      avg_instalaciones: null,
      avg_atencion: null,
      avg_precio: null,
      avg_estacionamiento: null,
    })
  }

  return NextResponse.json(data)
}
