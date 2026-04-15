import { Resend } from 'resend'
import { WeeklyReport } from '@/types/reports'

const resend = new Resend(process.env.RESEND_API_KEY)

function formatCurrency(value: number): string {
  return `$${value.toLocaleString('es-AR')} ARS`
}

function changeArrow(pct: number): string {
  return pct >= 0 ? '▲' : '▼'
}

function changeColor(pct: number): string {
  return pct >= 0 ? '#16A34A' : '#DC2626'
}

export async function sendWeeklyReportEmail(
  report: WeeklyReport,
  adminEmail: string,
  clubNombre: string,
  pdfUrl?: string
): Promise<void> {
  const isMock = process.env.NEXT_PUBLIC_MOCK_EMAILS === 'true'
  const { datos } = report
  const { resumen, proyeccion } = datos

  const periodoLabel = `${report.semana_inicio} al ${report.semana_fin}`

  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reporte Semanal — ${clubNombre}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #F8FAFC; margin: 0; padding: 0;">
  <div style="max-width: 600px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">

    <!-- Header -->
    <div style="background: #2563EB; padding: 32px; text-align: center;">
      <h1 style="color: #FFFFFF; font-size: 28px; margin: 0; font-weight: 800; letter-spacing: -0.5px;">Padelero</h1>
      <p style="color: #BFDBFE; font-size: 14px; margin: 8px 0 0;">Reporte Semanal — ${clubNombre}</p>
      <p style="color: #93C5FD; font-size: 12px; margin: 4px 0 0;">${periodoLabel}</p>
    </div>

    <!-- KPIs -->
    <div style="padding: 32px 24px 16px;">
      <h2 style="font-size: 18px; color: #1E293B; margin: 0 0 20px;">Resumen de la semana</h2>

      <table style="width: 100%; border-collapse: separate; border-spacing: 8px;">
        <tr>
          <td style="background: #F0F9FF; border-radius: 8px; padding: 16px; text-align: center; width: 33%;">
            <div style="font-size: 28px; font-weight: 800; color: #1E293B;">${resumen.reservas_total}</div>
            <div style="font-size: 12px; color: #64748B; margin-top: 4px;">Reservas</div>
            <div style="font-size: 11px; color: ${changeColor(resumen.reservas_cambio_pct)}; margin-top: 4px;">
              ${changeArrow(resumen.reservas_cambio_pct)} ${Math.abs(resumen.reservas_cambio_pct)}% vs semana ant.
            </div>
          </td>
          <td style="background: #F0FDF4; border-radius: 8px; padding: 16px; text-align: center; width: 33%;">
            <div style="font-size: 22px; font-weight: 800; color: #1E293B;">${formatCurrency(resumen.ingresos_total)}</div>
            <div style="font-size: 12px; color: #64748B; margin-top: 4px;">Ingresos</div>
            <div style="font-size: 11px; color: ${changeColor(resumen.ingresos_cambio_pct)}; margin-top: 4px;">
              ${changeArrow(resumen.ingresos_cambio_pct)} ${Math.abs(resumen.ingresos_cambio_pct)}% vs semana ant.
            </div>
          </td>
          <td style="background: #FFF7ED; border-radius: 8px; padding: 16px; text-align: center; width: 33%;">
            <div style="font-size: 28px; font-weight: 800; color: #1E293B;">${resumen.jugadores_unicos}</div>
            <div style="font-size: 12px; color: #64748B; margin-top: 4px;">Jugadores únicos</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Proyección -->
    <div style="padding: 0 24px 24px;">
      <div style="background: #EFF6FF; border-radius: 8px; padding: 16px;">
        <h3 style="font-size: 14px; color: #1D4ED8; margin: 0 0 12px;">Próxima semana</h3>
        <div style="display: flex; gap: 16px;">
          <span style="font-size: 13px; color: #1E293B;">
            <strong>${proyeccion.reservas_proxima_semana}</strong> reservas confirmadas
          </span>
          <span style="font-size: 13px; color: #1E293B; margin-left: 16px;">
            <strong>${formatCurrency(proyeccion.ingresos_proyectados)}</strong> proyectados
          </span>
        </div>
      </div>
    </div>

    <!-- CTA -->
    <div style="padding: 0 24px 32px; text-align: center;">
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/reportes/${report.id}"
         style="display: inline-block; background: #2563EB; color: #FFFFFF; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
        Ver reporte completo
      </a>
      ${pdfUrl ? `
      <br><br>
      <a href="${pdfUrl}" style="color: #2563EB; font-size: 13px; text-decoration: none;">
        📄 Descargar PDF
      </a>` : ''}
    </div>

    <!-- Footer -->
    <div style="background: #F8FAFC; padding: 16px 24px; text-align: center; border-top: 1px solid #E2E8F0;">
      <p style="font-size: 11px; color: #94A3B8; margin: 0;">
        Padelero.app — Reporte automático semanal
      </p>
      <p style="font-size: 11px; color: #CBD5E1; margin: 4px 0 0;">
        Para dejar de recibir estos emails, ingresá al dashboard y configurá tus preferencias.
      </p>
    </div>
  </div>
</body>
</html>`

  if (isMock) {
    console.log('[Weekly Report Email] MOCK — no se envía. Para:', adminEmail)
    console.log('[Weekly Report Email] Club:', clubNombre, '| Período:', periodoLabel)
    return
  }

  await resend.emails.send({
    from: 'Padelero <reportes@padelero.app>',
    to: adminEmail,
    subject: `📊 Reporte semanal ${clubNombre} — ${periodoLabel}`,
    html,
  })
}
