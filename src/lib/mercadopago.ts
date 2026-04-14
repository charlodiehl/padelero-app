import MercadoPagoConfig, { Preference, Payment } from 'mercadopago';

export interface CreatePreferenceInput {
  reservaId: string;
  titulo: string;       // e.g. "Cancha 2 – Club Padel Norte"
  monto: number;        // en ARS, entero
  fechaReserva: string; // "2026-04-15"
  horaInicio: string;   // "10:00"
  horaFin: string;      // "11:30"
  baseUrl: string;      // e.g. "https://padelero.app"
}

export interface PreferenceResult {
  preferenceId: string;
  initPoint: string;      // URL de Checkout Pro (producción)
  sandboxInitPoint: string; // URL de sandbox para testing
}

/**
 * Crea un cliente de MercadoPago con el access token del club.
 * NUNCA llamar desde el browser — solo desde server-side (API routes).
 */
function getMPClient(accessToken: string) {
  return new MercadoPagoConfig({ accessToken });
}

/**
 * Crea una preferencia de pago en MercadoPago para una reserva.
 * Retorna los URLs de checkout (prod y sandbox).
 */
export async function createPaymentPreference(
  input: CreatePreferenceInput,
  accessToken: string
): Promise<PreferenceResult> {
  const client = getMPClient(accessToken);
  const preference = new Preference(client);

  const response = await preference.create({
    body: {
      items: [
        {
          id: input.reservaId,
          title: input.titulo,
          description: `${input.fechaReserva} ${input.horaInicio}–${input.horaFin}`,
          quantity: 1,
          unit_price: input.monto,
          currency_id: 'ARS',
        },
      ],
      external_reference: input.reservaId,
      back_urls: {
        success: `${input.baseUrl}/pago/resultado?estado=aprobado&reserva=${input.reservaId}`,
        failure: `${input.baseUrl}/pago/resultado?estado=fallido&reserva=${input.reservaId}`,
        pending: `${input.baseUrl}/pago/resultado?estado=pendiente&reserva=${input.reservaId}`,
      },
      auto_return: 'approved',
      notification_url: `${input.baseUrl}/api/payments/webhook`,
      // Expira en 30 minutos para evitar reservas fantasma
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    },
  });

  return {
    preferenceId: response.id!,
    initPoint: response.init_point!,
    sandboxInitPoint: response.sandbox_init_point!,
  };
}

/**
 * Obtiene los detalles de un pago por su ID.
 * Usado en el webhook para confirmar el estado real del pago.
 */
export async function getPaymentDetails(paymentId: string, accessToken: string) {
  const client = getMPClient(accessToken);
  const payment = new Payment(client);
  return payment.get({ id: paymentId });
}
