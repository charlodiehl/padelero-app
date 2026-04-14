import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/waitlist/confirm/:entryId
// El jugador confirma el turno dentro de los 15 minutos de la notificación
export async function POST(
  _req: NextRequest,
  { params }: { params: { entryId: string } }
) {
  const { entryId } = params;

  if (!entryId) {
    return NextResponse.json({ error: 'Falta entryId' }, { status: 400 });
  }

  try {
    // Obtener la entrada
    const { data: entry, error: fetchError } = await supabaseAdmin
      .from('waitlist_entries')
      .select('*')
      .eq('id', entryId)
      .single();

    if (fetchError || !entry) {
      return NextResponse.json({ error: 'Entrada no encontrada' }, { status: 404 });
    }

    if (entry.estado !== 'notified') {
      return NextResponse.json(
        { error: `La entrada no está en estado "notified" (estado actual: ${entry.estado})` },
        { status: 400 }
      );
    }

    // Verificar que no haya expirado la ventana de 15 minutos
    if (entry.expira_at && new Date(entry.expira_at) < new Date()) {
      // Marcar como expirada
      await supabaseAdmin
        .from('waitlist_entries')
        .update({ estado: 'expired' })
        .eq('id', entryId);

      return NextResponse.json(
        { error: 'La ventana de confirmación de 15 minutos ha expirado' },
        { status: 410 }
      );
    }

    // Confirmar la entrada
    const { data: updated, error: updateError } = await supabaseAdmin
      .from('waitlist_entries')
      .update({ estado: 'confirmed' })
      .eq('id', entryId)
      .select()
      .single();

    if (updateError) {
      console.error('[waitlist/confirm] Error confirmando:', updateError);
      return NextResponse.json({ error: 'No se pudo confirmar la entrada' }, { status: 500 });
    }

    return NextResponse.json({ entry: updated, message: 'Turno confirmado exitosamente' });
  } catch (err) {
    console.error('[waitlist/confirm] Error inesperado:', err);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
