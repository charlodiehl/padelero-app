'use client'

/**
 * /dashboard/caja
 * Panel de Caja para administradores de clubes — PAD-43
 *
 * Muestra reservas con estado de pago, resumen financiero y permite
 * marcar reservas como pagadas/pendientes. Exporta a CSV.
 */

import { useEffect, useState, useCallback } from 'react'
import {
  DollarSign,
  Clock,
  Calendar,
  Download,
  AlertCircle,
  CheckCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react'

type PaymentStatus = 'paid' | 'pending' | 'cancelled'
type Periodo = 'hoy' | 'semana' | 'mes'

interface Cancha {
  id: string
  nombre: string
  numero: number
  club_id: string
}

interface Usuario {
  id: string
  email: string
  phone: string | null
}

interface Reserva {
  id: string
  fecha: string
  hora_inicio: string
  hora_fin: string
  precio_total: number | null
  estado: string
  payment_status: PaymentStatus
  created_at: string
  cancha: Cancha
  usuario: Usuario
}

interface Resumen {
  totalCobrado: number
  totalPendiente: number
  cantidadReservas: number
  periodo: string
}

const PERIODO_LABEL: Record<Periodo, string> = {
  hoy: 'Hoy',
  semana: 'Esta semana',
  mes: 'Últimos 30 días',
}

const PAYMENT_CONFIG: Record<
  PaymentStatus,
  { label: string; color: string; icon: React.ReactNode }
> = {
  paid: {
    label: 'Pagado',
    color: 'text-green-700 bg-green-50 border-green-200',
    icon: <CheckCircle size={13} />,
  },
  pending: {
    label: 'Pendiente',
    color: 'text-yellow-700 bg-yellow-50 border-yellow-200',
    icon: <Clock size={13} />,
  },
  cancelled: {
    label: 'Cancelado',
    color: 'text-red-700 bg-red-50 border-red-200',
    icon: <XCircle size={13} />,
  },
}

export default function CajaPage() {
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [periodo, setPeriodo] = useState<Periodo>('mes')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/caja?periodo=${periodo}`)
      if (!res.ok) throw new Error(`Error ${res.status}`)
      const data = await res.json()
      setReservas(data.reservas)
      setResumen(data.resumen)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }, [periodo])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  async function handlePaymentToggle(reserva: Reserva) {
    const nextStatus: PaymentStatus =
      reserva.payment_status === 'paid' ? 'pending' : 'paid'

    setUpdating(reserva.id)
    try {
      const res = await fetch('/api/caja', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reserva.id, payment_status: nextStatus }),
      })
      if (!res.ok) throw new Error(`Error ${res.status}`)

      setReservas((prev) =>
        prev.map((r) =>
          r.id === reserva.id ? { ...r, payment_status: nextStatus } : r
        )
      )

      // Recalcular resumen localmente para respuesta inmediata
      setResumen((prev) => {
        if (!prev) return prev
        const precio = reserva.precio_total ?? 0
        if (nextStatus === 'paid') {
          return {
            ...prev,
            totalCobrado: prev.totalCobrado + precio,
            totalPendiente: prev.totalPendiente - precio,
          }
        } else {
          return {
            ...prev,
            totalCobrado: prev.totalCobrado - precio,
            totalPendiente: prev.totalPendiente + precio,
          }
        }
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error actualizando')
    } finally {
      setUpdating(null)
    }
  }

  function exportCSV() {
    const headers = ['Fecha', 'Cancha', 'Jugador', 'Monto', 'Estado Pago', 'Estado Reserva']
    const rows = reservas.map((r) => [
      r.fecha,
      r.cancha?.nombre ?? `Cancha ${r.cancha?.numero ?? ''}`,
      r.usuario?.email ?? '',
      r.precio_total?.toString() ?? '0',
      r.payment_status,
      r.estado,
    ])

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n')

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `caja_${periodo}_${new Date().toISOString().substring(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-100 rounded-xl">
            <DollarSign className="text-emerald-600" size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Panel de Caja</h1>
            <p className="text-sm text-gray-500">Gestión de pagos de reservas</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Filtro de período */}
          <div className="flex rounded-lg border border-gray-200 overflow-hidden">
            {(Object.keys(PERIODO_LABEL) as Periodo[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriodo(p)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  periodo === p
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {PERIODO_LABEL[p]}
              </button>
            ))}
          </div>

          <button
            onClick={fetchData}
            disabled={loading}
            className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 disabled:opacity-50"
            title="Actualizar"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={exportCSV}
            disabled={reservas.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-700 disabled:opacity-40 transition-colors"
          >
            <Download size={15} />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Resumen financiero */}
      {resumen && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SummaryCard
            icon={<CheckCircle size={20} />}
            label="Total cobrado"
            value={formatPeso(resumen.totalCobrado)}
            color="green"
            sub={PERIODO_LABEL[periodo]}
          />
          <SummaryCard
            icon={<Clock size={20} />}
            label="Total pendiente"
            value={formatPeso(resumen.totalPendiente)}
            color="yellow"
            sub="Por cobrar"
          />
          <SummaryCard
            icon={<Calendar size={20} />}
            label="Reservas"
            value={resumen.cantidadReservas.toLocaleString('es-AR')}
            color="blue"
            sub={PERIODO_LABEL[periodo]}
          />
        </div>
      )}

      {/* Tabla de reservas */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Reservas</h2>
          {reservas.length > 0 && (
            <span className="text-xs text-gray-500">{reservas.length} resultado{reservas.length !== 1 ? 's' : ''}</span>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
          </div>
        ) : reservas.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            No hay reservas en este período
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Fecha</th>
                  <th className="px-4 py-3 text-left">Cancha</th>
                  <th className="px-4 py-3 text-left">Jugador</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3 text-center">Estado pago</th>
                  <th className="px-4 py-3 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {reservas.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">
                      <div className="font-medium">{formatFecha(r.fecha)}</div>
                      <div className="text-xs text-gray-400">
                        {formatHora(r.hora_inicio)} – {formatHora(r.hora_fin)}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {r.cancha?.nombre ?? `Cancha ${r.cancha?.numero ?? ''}`}
                    </td>
                    <td className="px-4 py-3 text-gray-600 max-w-[180px] truncate">
                      {r.usuario?.email ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">
                      {r.precio_total != null ? formatPeso(r.precio_total) : '—'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <PaymentBadge status={r.payment_status} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      {r.payment_status !== 'cancelled' && (
                        <button
                          onClick={() => handlePaymentToggle(r)}
                          disabled={updating === r.id}
                          className={`text-xs px-2.5 py-1 rounded-lg font-medium border transition-colors disabled:opacity-50 ${
                            r.payment_status === 'paid'
                              ? 'border-yellow-300 text-yellow-700 hover:bg-yellow-50'
                              : 'border-green-300 text-green-700 hover:bg-green-50'
                          }`}
                        >
                          {updating === r.id ? (
                            <span className="inline-block h-3 w-3 animate-spin rounded-full border-b border-current" />
                          ) : r.payment_status === 'paid' ? (
                            'Marcar pendiente'
                          ) : (
                            'Marcar pagado'
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Subcomponentes ──────────────────────────────────────────────────────────

function SummaryCard({
  icon,
  label,
  value,
  color,
  sub,
}: {
  icon: React.ReactNode
  label: string
  value: string
  color: 'green' | 'yellow' | 'blue'
  sub: string
}) {
  const colorMap = {
    green: 'text-green-600 bg-green-50',
    yellow: 'text-yellow-600 bg-yellow-50',
    blue: 'text-blue-600 bg-blue-50',
  }
  return (
    <div className="bg-white rounded-xl border p-5">
      <div className={`inline-flex p-2 rounded-lg mb-3 ${colorMap[color]}`}>{icon}</div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-700 mt-0.5">{label}</div>
      <div className="text-xs text-gray-400 mt-1">{sub}</div>
    </div>
  )
}

function PaymentBadge({ status }: { status: PaymentStatus }) {
  const cfg = PAYMENT_CONFIG[status]
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.color}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  )
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatPeso(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatFecha(fecha: string): string {
  const d = new Date(fecha + 'T12:00:00')
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function formatHora(hora: string): string {
  if (!hora) return ''
  return hora.substring(0, 5)
}
