'use client'

import { useState, useEffect } from 'react'
import {
  ArrowLeft,
  Download,
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Calendar,
  BarChart2,
} from 'lucide-react'
import { WeeklyReport } from '@/types/reports'

// Demo club ID — en prod vendría del contexto de auth
const DEMO_CLUB_ID = 'demo-club-id'

function formatCurrency(value: number): string {
  return `$${(value ?? 0).toLocaleString('es-AR')}`
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('es-AR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

interface KPICardProps {
  label: string
  value: string | number
  change?: number
  icon: React.ReactNode
  color: string
}

function KPICard({ label, value, change, icon, color }: KPICardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {change !== undefined && (
            <div className={`flex items-center gap-1 mt-1 text-xs font-medium ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {Math.abs(change)}% vs semana anterior
            </div>
          )}
        </div>
        <div className={`w-10 h-10 ${color} rounded-lg flex items-center justify-center`}>
          {icon}
        </div>
      </div>
    </div>
  )
}

export default function ReporteDetailPage({
  params,
}: {
  params: { reportId: string }
}) {
  const [report, setReport] = useState<WeeklyReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const clubId = DEMO_CLUB_ID

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/clubs/${clubId}/reports/${params.reportId}`)
        if (!res.ok) throw new Error('Reporte no encontrado')
        const json = await res.json()
        setReport(json.report)
      } catch (e: any) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [params.reportId])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-400">Cargando reporte...</div>
      </div>
    )
  }

  if (error || !report) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500">{error ?? 'Reporte no encontrado'}</p>
          <a href="/dashboard/reportes" className="text-blue-600 text-sm mt-2 block">
            ← Volver a reportes
          </a>
        </div>
      </div>
    )
  }

  const { datos } = report
  const { resumen, por_cancha, top_jugadores, proyeccion } = datos

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <a
                href="/dashboard/reportes"
                className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm">Reportes</span>
              </a>
              <span className="text-gray-300">/</span>
              <span className="text-gray-700 font-medium text-sm">
                {report.semana_inicio} — {report.semana_fin}
              </span>
            </div>
            <a
              href={`/api/clubs/${clubId}/reports/${report.id}/pdf`}
              download
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <Download className="w-4 h-4" />
              Descargar PDF
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Reporte Semanal</h1>
          <p className="text-gray-500 text-sm mt-1">
            {formatDate(report.semana_inicio)} al {formatDate(report.semana_fin)}
          </p>
        </div>

        {/* KPIs principales */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <KPICard
            label="Reservas completadas"
            value={resumen.reservas_total}
            change={resumen.reservas_cambio_pct}
            icon={<Calendar className="w-5 h-5 text-blue-600" />}
            color="bg-blue-50"
          />
          <KPICard
            label="Ingresos totales"
            value={formatCurrency(resumen.ingresos_total)}
            change={resumen.ingresos_cambio_pct}
            icon={<DollarSign className="w-5 h-5 text-green-600" />}
            color="bg-green-50"
          />
          <KPICard
            label="Jugadores únicos"
            value={resumen.jugadores_unicos}
            icon={<Users className="w-5 h-5 text-purple-600" />}
            color="bg-purple-50"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Por cancha */}
          {por_cancha && por_cancha.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-blue-600" />
                Ocupación por cancha
              </h2>
              <div className="space-y-3">
                {por_cancha.map((cancha, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <span className="text-sm text-gray-700">{cancha.nombre}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-gray-500">{cancha.horas_reservadas} reservas</span>
                      <span className="font-medium text-gray-900">{formatCurrency(cancha.ingresos)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Proyección */}
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-600" />
              Proyección próxima semana
            </h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-sm text-blue-700">Reservas confirmadas</span>
                <span className="font-bold text-blue-900">{proyeccion.reservas_proxima_semana}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-sm text-green-700">Ingresos proyectados</span>
                <span className="font-bold text-green-900">{formatCurrency(proyeccion.ingresos_proyectados)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Top jugadores */}
        {top_jugadores && top_jugadores.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-600" />
              Top jugadores de la semana
            </h2>
            <div className="space-y-2">
              {top_jugadores.slice(0, 5).map((jugador, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-xs font-bold">
                      {i + 1}
                    </span>
                    <span className="text-sm text-gray-700 font-mono">
                      {jugador.usuario_id.slice(0, 8)}...
                    </span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">
                    {jugador.total_reservas} reservas
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
