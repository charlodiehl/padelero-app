'use client'

/**
 * /dashboard/notificaciones
 * Dashboard de notificaciones WhatsApp — PAD-30
 *
 * Muestra estadísticas de notificaciones enviadas: confirmaciones,
 * recordatorios y cancelaciones, con conteos por estado.
 */

import { createClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { MessageSquare, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react'

interface NotificationStat {
  dia: string
  tipo: 'confirmacion' | 'recordatorio_24h' | 'cancelacion'
  estado: 'enviado' | 'fallido' | 'omitido' | 'pendiente'
  cantidad: number
}

interface Summary {
  total: number
  enviados: number
  fallidos: number
  omitidos: number
  confirmaciones: number
  recordatorios: number
  cancelaciones: number
}

const TIPO_LABEL: Record<string, string> = {
  confirmacion: '✅ Confirmación',
  recordatorio_24h: '⏰ Recordatorio 24hs',
  cancelacion: '❌ Cancelación',
}

const ESTADO_COLOR: Record<string, string> = {
  enviado: 'text-green-600 bg-green-50',
  fallido: 'text-red-600 bg-red-50',
  omitido: 'text-yellow-600 bg-yellow-50',
  pendiente: 'text-gray-600 bg-gray-50',
}

export default function NotificacionesPage() {
  const [stats, setStats] = useState<NotificationStat[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchStats() {
      try {
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
        )

        // Últimos 30 días de stats
        const thirtyDaysAgo = new Date()
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

        const { data, error: fetchError } = await supabase
          .from('notification_logs')
          .select('tipo, estado, created_at')
          .gte('created_at', thirtyDaysAgo.toISOString())
          .order('created_at', { ascending: false })

        if (fetchError) throw new Error(fetchError.message)

        const rows = data ?? []

        // Calcular resumen
        const s: Summary = {
          total: rows.length,
          enviados: rows.filter((r) => r.estado === 'enviado').length,
          fallidos: rows.filter((r) => r.estado === 'fallido').length,
          omitidos: rows.filter((r) => r.estado === 'omitido').length,
          confirmaciones: rows.filter((r) => r.tipo === 'confirmacion').length,
          recordatorios: rows.filter((r) => r.tipo === 'recordatorio_24h').length,
          cancelaciones: rows.filter((r) => r.tipo === 'cancelacion').length,
        }
        setSummary(s)

        // Agrupar por día + tipo + estado para la tabla
        const grouped: Record<string, NotificationStat> = {}
        for (const row of rows) {
          const dia = row.created_at.substring(0, 10)
          const key = `${dia}_${row.tipo}_${row.estado}`
          if (!grouped[key]) {
            grouped[key] = { dia, tipo: row.tipo, estado: row.estado, cantidad: 0 }
          }
          grouped[key].cantidad++
        }
        setStats(Object.values(grouped).sort((a, b) => b.dia.localeCompare(a.dia)))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error desconocido')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 rounded-xl border border-red-200 text-red-700">
        <AlertCircle className="inline mr-2" size={16} />
        Error cargando estadísticas: {error}
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 bg-green-100 rounded-xl">
          <MessageSquare className="text-green-600" size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notificaciones WhatsApp</h1>
          <p className="text-sm text-gray-500">Últimos 30 días</p>
        </div>
      </div>

      {/* KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard
            icon={<MessageSquare size={20} />}
            label="Total enviados"
            value={summary.enviados}
            color="green"
          />
          <KpiCard
            icon={<CheckCircle size={20} />}
            label="Confirmaciones"
            value={summary.confirmaciones}
            color="blue"
          />
          <KpiCard
            icon={<Clock size={20} />}
            label="Recordatorios"
            value={summary.recordatorios}
            color="yellow"
          />
          <KpiCard
            icon={<XCircle size={20} />}
            label="Fallidos"
            value={summary.fallidos}
            color="red"
          />
        </div>
      )}

      {/* Tasa de éxito */}
      {summary && summary.total > 0 && (
        <div className="bg-white rounded-xl border p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Tasa de entrega</h2>
          <div className="flex items-center gap-4">
            <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
              <div
                className="bg-green-500 h-full rounded-full transition-all"
                style={{ width: `${Math.round((summary.enviados / summary.total) * 100)}%` }}
              />
            </div>
            <span className="text-lg font-bold text-green-600">
              {Math.round((summary.enviados / summary.total) * 100)}%
            </span>
          </div>
          <div className="mt-2 flex gap-4 text-xs text-gray-500">
            <span>✅ {summary.enviados} enviados</span>
            <span>⚠️ {summary.omitidos} omitidos (sin teléfono)</span>
            <span>❌ {summary.fallidos} fallidos</span>
          </div>
        </div>
      )}

      {/* Tabla de actividad */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="font-semibold text-gray-900">Actividad reciente</h2>
        </div>
        {stats.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            No hay notificaciones en los últimos 30 días
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Fecha</th>
                <th className="px-4 py-3 text-left">Tipo</th>
                <th className="px-4 py-3 text-left">Estado</th>
                <th className="px-4 py-3 text-right">Cantidad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {stats.map((stat, i) => (
                <tr key={i} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-600">
                    {formatFechaTabla(stat.dia)}
                  </td>
                  <td className="px-4 py-3">
                    {TIPO_LABEL[stat.tipo] ?? stat.tipo}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${ESTADO_COLOR[stat.estado] ?? ''}`}>
                      {stat.estado}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">
                    {stat.cantidad}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Info de configuración */}
      <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 text-sm text-blue-800">
        <p className="font-semibold mb-1">⚙️ Configuración activa</p>
        <ul className="space-y-1 text-blue-700">
          <li>• Proveedor: <strong>Kapso WhatsApp API</strong></li>
          <li>• Bot: <strong>{process.env.NEXT_PUBLIC_WHATSAPP_BOT_PHONE}</strong></li>
          <li>• Recordatorios: diarios a las 10:00 AM (Argentina)</li>
          <li>• Confirmaciones y cancelaciones: en tiempo real vía webhook</li>
        </ul>
      </div>
    </div>
  )
}

// ─── Subcomponentes ──────────────────────────────────────────────────────────

function KpiCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: number
  color: 'green' | 'blue' | 'yellow' | 'red'
}) {
  const colorMap = {
    green: 'text-green-600 bg-green-50',
    blue: 'text-blue-600 bg-blue-50',
    yellow: 'text-yellow-600 bg-yellow-50',
    red: 'text-red-600 bg-red-50',
  }
  return (
    <div className="bg-white rounded-xl border p-4">
      <div className={`inline-flex p-2 rounded-lg mb-3 ${colorMap[color]}`}>{icon}</div>
      <div className="text-2xl font-bold text-gray-900">{value.toLocaleString('es-AR')}</div>
      <div className="text-xs text-gray-500 mt-1">{label}</div>
    </div>
  )
}

function formatFechaTabla(fechaISO: string): string {
  const d = new Date(fechaISO + 'T12:00:00')
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}
