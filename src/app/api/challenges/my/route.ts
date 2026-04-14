import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

/**
 * GET /api/challenges/my?user_id=xxx&estado=pending,accepted
 *
 * Retorna los desafíos enviados y recibidos del jugador.
 * - Primero expira los challenges vencidos
 * - Devuelve challenges ordenados por fecha de creación descendente
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userId = searchParams.get('user_id');
  const estadoParam = searchParams.get('estado'); // opcional, ej: "pending,accepted"

  if (!userId) {
    return NextResponse.json({ error: 'user_id es requerido' }, { status: 400 });
  }

  // Expirar challenges pendientes vencidos del usuario
  await supabaseAdmin
    .from('challenges')
    .update({ estado: 'expired' })
    .eq('estado', 'pending')
    .lt('expira_at', new Date().toISOString())
    .or(`challenger_id.eq.${userId},challenged_id.eq.${userId}`);

  // Construir query
  let query = supabaseAdmin
    .from('challenges')
    .select(`
      *,
      challenger:users!challenges_challenger_id_fkey(id, nombre, telefono),
      challenged:users!challenges_challenged_id_fkey(id, nombre, telefono),
      club:clubs(id, nombre),
      resultado:challenge_results(*)
    `)
    .or(`challenger_id.eq.${userId},challenged_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (estadoParam) {
    const estados = estadoParam.split(',').map((e) => e.trim());
    query = query.in('estado', estados);
  }

  const { data: challenges, error } = await query;

  if (error) {
    console.error('[challenges/my] Error fetching:', error);
    return NextResponse.json({ error: 'Error obteniendo desafíos' }, { status: 500 });
  }

  // Separar en enviados y recibidos
  const enviados = challenges?.filter((c) => c.challenger_id === userId) ?? [];
  const recibidos = challenges?.filter((c) => c.challenged_id === userId) ?? [];

  return NextResponse.json({
    total: challenges?.length ?? 0,
    enviados,
    recibidos,
  });
}
