import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { validateDiscountCode } from '@/lib/discount-codes';
import { ValidateCodeRequest } from '@/types/discount-codes';

// POST /api/discount-codes/validate
// Body: ValidateCodeRequest
// Response: ValidateCodeResponse
export async function POST(req: NextRequest) {
  const supabase = createServerClient();

  let body: ValidateCodeRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'JSON inválido.' }, { status: 400 });
  }

  const { codigo, club_id, usuario_id, cancha_id, reserva_ars, hora_inicio, hora_fin, dia_semana } = body;

  if (!codigo || !club_id || !usuario_id || !cancha_id || reserva_ars === undefined) {
    return NextResponse.json({ error: 'Faltan campos requeridos.' }, { status: 400 });
  }

  // Buscar el código en la DB
  const { data: code, error: codeError } = await supabase
    .from('discount_codes')
    .select('*')
    .eq('club_id', club_id)
    .eq('codigo', codigo.toUpperCase().trim())
    .single();

  if (codeError || !code) {
    return NextResponse.json({
      valido: false,
      descuento_ars: 0,
      precio_final_ars: reserva_ars,
      mensaje: 'Código no encontrado.',
    });
  }

  // Contar usos del usuario para este código
  const { count: usosDelUsuario } = await supabase
    .from('discount_code_uses')
    .select('id', { count: 'exact', head: true })
    .eq('code_id', code.id)
    .eq('usuario_id', usuario_id);

  const result = validateDiscountCode(code, usosDelUsuario ?? 0, body);

  return NextResponse.json(result);
}
