'use client'

import { useState, useEffect } from 'react'
import {
  FileText,
  Download,
  Calendar,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  ChevronRight,
  BarChart2,
} from 'lucide-react'

interface ReportSummary {
  id: string
  club_id: string
  semana_inicio: string
  semana_fin: string
  pdf_url: string | null
  enviado_at: string | null
  created_at: string
  resumen?: {
    reservas_total: number
    ingresos_total: number
    reservas_cambio_pct: number
    ingresos_cambio_pct: number
    jugadores_unicos: number
  }
}

// Club ID de demo — en prod vendría del contexto de auth
const DEMO_CLUB_ID = 'demo-club-id'

function formatCurrency(value: number): string {
  return `$${(value ?? 0).toLocaleString('es-AR')}`
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function ChangeIndicator({ pct }: { pct: number }) {
  const isPositive = pct >= 0
  const Icon = isPositive ? TrendingUp : TrendingDown
  return (
    <span className={`flex items-center gap-1 text-xs font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
      <Icon className="w-3 h-3" />
      {Math.abs(pct)}%
    </span>
  )
}

export default function ReportesPage() {
  const [reports, setReports] = useState<ReportSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [showCustomRange, setShowCustomRange] = useState(false)
  const [customFechaInicio, setCustomFechaInicio] = useState('')
  const [customFechaFin, setCustomFechaFin] = useState('')
  const [error, setError] = useState<string | null>(null)

  // En prod esto vendría del contexto del club autenticado
  const clubId = DEMO_CLUB_ID

  async function loadReports() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/clubs/${clubId}/reports`)
      if (!res.ok) throw new Error('Error cargando reportes')
      const json = await res.json()
      setReports(json.reports ?? [])
    } catch (e) {
      setError('No se pudieron cargar los reportes.')
    } finally {
      setLoading(false)
    }
  }

  async function generateReport() {
    if (!customFechaInicio || !customFechaFin) return
    setGenerating(true)
    setError(null)
    try {
      const res = await fetch(`/api/clubs/${clubId}/reports/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fechaInicio: customFechaInicio, fechaFin: customFechaFin }),
      })
      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error ?? 'Error generando reporte')
      }
      setShowCustomRange(false)
      setCustomFechaInicio('')
      setCustomFechaFin('')
      await loadReports()
    } catch (e: any) {
      setError(e.message)
    } finally {
      setGenerating(false)
    }
  }

  useEffect(() => {
    loadReports()
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Padelero</span>
              <span className="text-gray-400">/</span>
              <span className="text-gray-600 font-medium">Reportes</span>
            </div>
            <button
              onClick={() => setShowCustomRange(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              Generar reporte personalizado
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Reportes Semanales</h1>
          <p className="text-gray-500 text-sm mt-1">
            Se generan automáticamente cada lunes a las 08:00 y se envían por email al administrador.
          </p>
        </div>

        {/* Modal: generar reporte personalizado */}
        {showCustomRange && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Generar reporte personalizado</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de inicio</label>
                  <input
                    type="date"
                    value={customFechaInicio}
                    onChange={e => setCustomFechaInicio(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Fecha de fin</label>
                  <input
                    type="date"
                    value={customFechaFin}
                    onChange={e => setCustomFechaFin(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowCustomRange(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={generateReport}
                  disabled={!customFechaInicio || !customFechaFin || generating}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {generating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Generando...
                    </>
                  ) : (
                    'Generar reporte'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && !showCustomRange && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Lista de reportes */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="w-6 h-6 text-gray-400 animate-spin" />
          </div>
        ) : reports.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
            <BarChart2 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">No hay reportes todavía</p>
            <p className="text-sm text-gray-400 mt-1">
              El primer reporte se generará automáticamente el próximo lunes.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map(report => (
              <div
                key={report.id}
                className="bg-white rounded-xl border border-gray-200 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-center justify-between p-4 sm:p-5">
                  {/* Período */}
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">
                        {formatDate(report.semana_inicio)} — {formatDate(report.semana_fin)}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Generado el {formatDate(report.created_at)}
                        {report.enviado_at && ` · Enviado por email`}
                      </p>
                    </div>
                  </div>

                  {/* KPIs resumidos */}
                  {report.resumen && (
                    <div className="hidden sm:flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-xs text-gray-400">Reservas</p>
                        <div className="flex items-center gap-1.5 justify-end">
                          <p className="font-bold text-gray-900">{report.resumen.reservas_total}</p>
                          <ChangeIndicator pct={report.resumen.reservas_cambio_pct} />
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400">Ingresos</p>
                        <div className="flex items-center gap-1.5 justify-end">
                          <p className="font-bold text-gray-900">{formatCurrency(report.resumen.ingresos_total)}</p>
                          <ChangeIndicator pct={report.resumen.ingresos_cambio_pct} />
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400">Jugadores</p>
                        <p className="font-bold text-gray-900">{report.resumen.jugadores_unicos}</p>
                      </div>
                    </div>
                  )}

                  {/* Acciones */}
                  <div className="flex items-center gap-2 ml-4">
                    <a
                      href={`/api/clubs/${report.club_id}/reports/${report.id}/pdf`}
                      download
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                      title="Descargar PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PDF
                    </a>
                    <a
                      href={`/dashboard/reportes/${report.id}`}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700 transition-colors"
                    >
                      Ver
                      <ChevronRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
