'use client'

import { useEffect, useState } from 'react'
import { Calendar, Clock, MapPin, Pause, Play, X, RefreshCw } from 'lucide-react'

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const DIAS_SEMANA_COMPLETO = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']

interface RecurringBooking {
  id: string
  club_id: string
  cancha_id: string
  usuario_id: string | null
  dia_semana: number
  hora_inicio: string
  hora_fin: string
  fecha_inicio: string
  fecha_fin: string | null
  estado: 'active' | 'paused' | 'cancelled'
  precio_por_sesion: number
  canchas?: { id: string; nombre: string; tipo: string; superficie: string }
  clubes?: { id: string; nombre: string; direccion: string }
}

const ESTADO_CONFIG = {
  active: { label: 'Activo', color: 'bg-green-100 text-green-700' },
  paused: { label: 'Pausado', color: 'bg-yellow-100 text-yellow-700' },
  cancelled: { label: 'Cancelado', color: 'bg-red-100 text-red-700' },
}

export default function MisTurnosFijosPage() {
  const [turnos, setTurnos] = useState<RecurringBooking[]>([])
  const [loading, setLoading] = useState(true)
  const [accionando, setAccionando] = useState<string | null>(null)

  // En producción, el jugador_id vendría del contexto de auth
  // Por ahora lo obtenemos de query param para facilitar el testing
  const usuarioId =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('usuario_id') : null

  useEffect(() => {
    if (!usuarioId) {
      setLoading(false)
      return
    }
    fetchTurnos()
  }, [usuarioId])

  async function fetchTurnos() {
    setLoading(true)
    try {
      const res = await fetch(`/api/recurring-bookings/my?usuario_id=${usuarioId}`)
      const json = await res.json()
      setTurnos(json.data ?? [])
    } catch (e) {
      console.error('Error cargando turnos fijos:', e)
    } finally {
      setLoading(false)
    }
  }

  async function pausarReactivar(id: string) {
    setAccionando(id)
    try {
      await fetch(`/api/recurring-bookings/${id}/pause`, { method: 'PATCH' })
      await fetchTurnos()
    } finally {
      setAccionando(null)
    }
  }

  async function cancelar(id: string) {
    if (!confirm('¿Querés cancelar este turno fijo? Esta acción no se puede deshacer.')) return
    setAccionando(id)
    try {
      await fetch(`/api/recurring-bookings/${id}?modo=desde_ahora`, { method: 'DELETE' })
      await fetchTurnos()
    } finally {
      setAccionando(null)
    }
  }

  if (!usuarioId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center text-gray-500">
          <Calendar className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p>Iniciá sesión para ver tus turnos fijos</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
            <RefreshCw className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Mis turnos fijos</h1>
            <p className="text-sm text-gray-500">Tus reservas semanales recurrentes</p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Sin turnos */}
        {!loading && turnos.length === 0 && (
          <div className="bg-white rounded-2xl p-8 text-center shadow-sm border border-gray-100">
            <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="font-medium text-gray-700">No tenés turnos fijos activos</p>
            <p className="text-sm text-gray-500 mt-1">
              Cuando reserves una cancha, activá el toggle de &quot;turno fijo semanal&quot; para repetirla automáticamente.
            </p>
          </div>
        )}

        {/* Lista de turnos */}
        <div className="space-y-3">
          {turnos.map((turno) => {
            const estadoConf = ESTADO_CONFIG[turno.estado]
            const esActivo = turno.estado === 'active'
            const esPausado = turno.estado === 'paused'

            return (
              <div
                key={turno.id}
                className={`bg-white rounded-2xl p-4 shadow-sm border ${
                  turno.estado === 'cancelled' ? 'border-red-100 opacity-60' : 'border-gray-100'
                }`}
              >
                {/* Encabezado */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                      <span className="text-xs font-bold text-green-600">
                        {DIAS_SEMANA[turno.dia_semana]}
                      </span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">
                        {DIAS_SEMANA_COMPLETO[turno.dia_semana]}s
                      </p>
                      <p className="text-xs text-gray-500">
                        Turno fijo desde {new Date(turno.fecha_inicio).toLocaleDateString('es-AR')}
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${estadoConf.color}`}>
                    {estadoConf.label}
                  </span>
                </div>

                {/* Detalles */}
                <div className="space-y-1.5 mb-4">
                  {turno.clubes && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                      <span>{turno.clubes.nombre}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                    <span>
                      {turno.hora_inicio.slice(0, 5)} – {turno.hora_fin.slice(0, 5)}
                      {turno.canchas && ` · ${turno.canchas.nombre}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="w-3.5 h-3.5 flex items-center justify-center text-gray-400 text-xs flex-shrink-0">
                      $
                    </span>
                    <span>
                      ${turno.precio_por_sesion.toLocaleString('es-AR')} por sesión
                      {turno.fecha_fin
                        ? ` · hasta ${new Date(turno.fecha_fin).toLocaleDateString('es-AR')}`
                        : ' · sin fecha de vencimiento'}
                    </span>
                  </div>
                </div>

                {/* Acciones */}
                {turno.estado !== 'cancelled' && (
                  <div className="flex gap-2 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => pausarReactivar(turno.id)}
                      disabled={accionando === turno.id}
                      className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                        esActivo
                          ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                          : 'bg-green-50 text-green-700 hover:bg-green-100'
                      } disabled:opacity-50`}
                    >
                      {esActivo ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Pausar
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Reactivar
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => cancelar(turno.id)}
                      disabled={accionando === turno.id}
                      className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" /> Cancelar turno fijo
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </main>
  )
}
