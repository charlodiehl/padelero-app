import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  const { data, error } = await supabaseAdmin
    .from('qr_analytics_summary')
    .select('*')
    .eq('club_id', id)
    .order('total_scans', { ascending: false });

  if (error) {
    console.error('[qr-analytics] query error:', error);
    return NextResponse.json({ error: 'Error al obtener analytics' }, { status: 500 });
  }

  // Totales del club
  const totals = (data ?? []).reduce(
    (acc, row) => ({
      total_scans: acc.total_scans + (row.total_scans ?? 0),
      total_converted: acc.total_converted + (row.total_converted ?? 0),
      scans_7d: acc.scans_7d + (row.scans_7d ?? 0),
      scans_30d: acc.scans_30d + (row.scans_30d ?? 0),
    }),
    { total_scans: 0, total_converted: 0, scans_7d: 0, scans_30d: 0 }
  );

  return NextResponse.json({ canchas: data ?? [], totals });
}
