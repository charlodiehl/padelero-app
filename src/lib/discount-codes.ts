import { DiscountCode, ValidateCodeRequest, ValidateCodeResponse } from '@/types/discount-codes';

/**
 * Valida un código de descuento contra una reserva y calcula el monto a descontar.
 * Toda la lógica de negocio centralizada aquí para poder testarla en aislamiento.
 */
export function validateDiscountCode(
  code: DiscountCode,
  usosDelUsuario: number,
  request: ValidateCodeRequest,
): ValidateCodeResponse {
  const ahora = new Date();

  // 1. Código activo
  if (!code.activo) {
    return invalid('Este código no está activo.');
  }

  // 2. Fecha de vencimiento
  if (code.vence_at && new Date(code.vence_at) < ahora) {
    return invalid('Este código ha vencido.');
  }

  // 3. Usos totales
  if (code.max_usos_total !== null && code.usos_actuales >= code.max_usos_total) {
    return invalid('Este código ya alcanzó el máximo de usos.');
  }

  // 4. Usos por usuario
  if (usosDelUsuario >= code.max_usos_por_usuario) {
    return invalid('Ya usaste este código el máximo de veces permitidas.');
  }

  // 5. Restricción por cancha
  if (code.cancha_id && code.cancha_id !== request.cancha_id) {
    return invalid('Este código no aplica a esta cancha.');
  }

  // 6. Restricción por día de la semana
  if (code.dias_semana && code.dias_semana.length > 0) {
    if (!code.dias_semana.includes(request.dia_semana)) {
      const nombres = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
      const dias = code.dias_semana.map(d => nombres[d]).join(', ');
      return invalid(`Este código solo aplica los días: ${dias}.`);
    }
  }

  // 7. Restricción por horario
  if (code.horario_inicio && code.horario_fin) {
    const inicio = timeToMinutes(request.hora_inicio);
    const fin = timeToMinutes(request.hora_fin);
    const codeInicio = timeToMinutes(code.horario_inicio.slice(0, 5));
    const codeFin = timeToMinutes(code.horario_fin.slice(0, 5));
    if (inicio < codeInicio || fin > codeFin) {
      return invalid(`Este código solo aplica para turnos entre ${code.horario_inicio.slice(0, 5)} y ${code.horario_fin.slice(0, 5)}.`);
    }
  }

  // 8. Monto mínimo de reserva
  if (request.reserva_ars < code.min_reserva_ars) {
    return invalid(`Este código requiere una reserva mínima de $${code.min_reserva_ars}.`);
  }

  // Calcular descuento
  let descuento = 0;
  if (code.tipo === 'percent') {
    descuento = Math.round((request.reserva_ars * code.valor) / 100);
  } else if (code.tipo === 'fixed') {
    descuento = Math.min(code.valor, request.reserva_ars);
  } else if (code.tipo === 'free') {
    descuento = request.reserva_ars; // 100% off
  }

  const precioFinal = Math.max(0, request.reserva_ars - descuento);

  return {
    valido: true,
    descuento_ars: descuento,
    precio_final_ars: precioFinal,
    code,
  };
}

function invalid(mensaje: string): ValidateCodeResponse {
  return { valido: false, descuento_ars: 0, precio_final_ars: 0, mensaje };
}

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}
