import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/waitlist/my-entries?usuario_id=xxx
// Devuelve todas las entradas activas en waitlist del usuario
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const usuarioId = searchParams.get('usuario_id');

  if (!usuarioId) {
    return NextResponse.json({ error: 'Falta usuario_id' }, { status: 400 });
  }

  try {
    const { data, error } = await supabaseAdmin
      .from('waitlist_entries')
      .select('*')
      .eq('usuario_id', usuarioId)
      .in('estado', ['waiting', 'notified'])
      .order('created_at', { ascending: true });

    if (error) {
      console.error('[waitlist/my-entries] Error:', error);
      return NextResponse.json({ error: 'No se pudieron obtener las entradas' }, { status: 500 });
    }

    return NextResponse.json({ entries: data ?? [] });
  } catch (err) {
    console.error('[waitlist/my-entries] Error inesperado:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
