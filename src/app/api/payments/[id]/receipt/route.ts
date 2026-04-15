import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase'

/**
 * GET /api/payments/:id/receipt
 * Genera y devuelve un comprobante HTML del pago (listo para imprimir como PDF).
 * El frontend puede abrir esta URL en una nueva ventana y disparar window.print().
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const userId = req.headers.get('x-user-id')
  if (!userId) {
    return new NextResponse('No autenticado', { status: 401 })
  }

  const sb = createServiceClient()
  const { data: pago, error } = await sb
    .from('payment_history')
    .select(
      `*, reservas(fecha, hora_inicio, hora_fin, canchas(nombre, club_id))`,
    )
    .eq('id', params.id)
    .eq('usuario_id', userId)
    .single()

  if (error || !pago) {
    return new NextResponse('Pago no encontrado', { status: 404 })
  }

  const fechaPago = new Date(pago.created_at).toLocaleString('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
  })
  const montoFinal = (Number(pago.monto_ars) - Number(pago.monto_descuento_ars)).toLocaleString('es-AR')
  const reserva = pago.reservas as any

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Comprobante de Pago — Padelero</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 600px; margin: 40px auto; padding: 20px; color: #111; }
    .logo { font-size: 28px; font-weight: 900; color: #16a34a; margin-bottom: 4px; }
    .subtitle { color: #6b7280; font-size: 13px; margin-bottom: 32px; }
    h2 { font-size: 18px; border-bottom: 2px solid #16a34a; padding-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    td { padding: 8px 4px; font-size: 14px; }
    td:first-child { color: #6b7280; width: 45%; }
    td:last-child { font-weight: 600; }
    .total { font-size: 20px; color: #16a34a; }
    .footer { margin-top: 40px; font-size: 11px; color: #9ca3af; text-align: center; }
    @media print { body { margin: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="logo">🏓 Padelero</div>
  <div class="subtitle">padelero.app — Comprobante de Pago</div>

  <h2>Detalle del pago</h2>
  <table>
    <tr><td>N° de transacción</td><td>${pago.mp_payment_id ?? pago.id}</td></tr>
    <tr><td>Fecha de pago</td><td>${fechaPago}</td></tr>
    <tr><td>Concepto</td><td style="text-transform:capitalize">${pago.concepto}</td></tr>
    <tr><td>Método de pago</td><td>${pago.metodo_pago ?? '—'}</td></tr>
    <tr><td>Estado</td><td>${pago.estado}</td></tr>
  </table>

  ${reserva ? `
  <h2>Detalle de la reserva</h2>
  <table>
    <tr><td>Cancha</td><td>${reserva.canchas?.nombre ?? '—'}</td></tr>
    <tr><td>Fecha</td><td>${reserva.fecha}</td></tr>
    <tr><td>Horario</td><td>${reserva.hora_inicio} – ${reserva.hora_fin}</td></tr>
  </table>
  ` : ''}

  <h2>Monto</h2>
  <table>
    <tr><td>Subtotal</td><td>$${Number(pago.monto_ars).toLocaleString('es-AR')}</td></tr>
    ${Number(pago.monto_descuento_ars) > 0 ? `<tr><td>Descuento</td><td>-$${Number(pago.monto_descuento_ars).toLocaleString('es-AR')}</td></tr>` : ''}
    <tr><td>Total pagado</td><td class="total">$${montoFinal} ARS</td></tr>
  </table>

  <div class="footer">
    Este comprobante fue generado por Padelero.app.<br />
    Guardalo para futuras reclamaciones o declaraciones impositivas.
  </div>

  <div class="no-print" style="text-align:center; margin-top:32px;">
    <button onclick="window.print()" style="background:#16a34a;color:white;border:none;padding:12px 32px;border-radius:8px;font-size:16px;cursor:pointer;">
      Imprimir / Guardar PDF
    </button>
  </div>
</body>
</html>`

  return new NextResponse(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
