'use client'

/**
 * PAD-197 — Dashboard de Comunicados del Club
 * /panel/:slug/comunicados
 *
 * Lista los comunicados enviados con stats de entrega.
 * Botón para crear nuevo comunicado.
 */

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { MessageSquare, Plus, CheckCircle, XCircle, Clock, Users, AlertTriangle } from 'lucide-react'

interface Broadcast {
  id: string
  titulo: string
  mensaje: string
  segmento: 'all' | 'members' | 'active_last_30d'
  canal: 'whatsapp' | 'push' | 'ambos'
  estado: 'draft' | 'sent' | 'failed'
  total_destinatarios: number
  total_entregados: number
  enviado_at: string | null
  created_at: string
}

const SEGMENTO_LABELS: Record<string, string> = {
  all: 'Todos los jugadores',
  members: 'Solo miembros activos',
  active_last_30d: 'Jugadores activos (30 días)',
}

const CANAL_LABELS: Record<string, string> = {
  whatsapp: '📱 WhatsApp',
  push: '🔔 Push',
  ambos: '📱🔔 WhatsApp + Push',
}

export default function ComunicadosPage() {
  const params = useParams()
  const slug = params.slug as string

  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [clubId, setClubId] = useState<string | null>(null)

  // Resolver slug → club_id
  useEffect(() => {
    async function resolveClub() {
      try {
        const res = await fetch(`/api/clubs?slug=${slug}`)
        if (!res.ok) throw new Error('Club no encontrado')
        const data = await res.json()
        setClubId(data.club?.id ?? null)
      } catch (e) {
        setError(String(e))
      }
    }
    resolveClub()
  }, [slug])

  const fetchBroadcasts = useCallback(async () => {
    if (!clubId) return
    setLoading(true)
    try {
      const token = localStorage.getItem('sb-access-token') ?? ''
      const res = await fetch(`/api/clubs/${clubId}/broadcasts`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error((await res.json()).error ?? 'Error al cargar')
      const data = await res.json()
      setBroadcasts(data.broadcasts ?? [])
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }, [clubId])

  useEffect(() => {
    fetchBroadcasts()
  }, [fetchBroadcasts])

  function formatDate(iso: string | null) {
    if (!iso) return '—'
    return new Date(iso).toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function deliveryRate(b: Broadcast) {
    if (!b.total_destinatarios) return null
    return Math.round((b.total_entregados / b.total_destinatarios) * 100)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-7 h-7 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Comunicados</h1>
              <p className="text-sm text-gray-500">Mensajes masivos a tus jugadores</p>
            </div>
          </div>
          <Link
            href={`/panel/${slug}/comunicados/nuevo`}
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
          >
            <Plus className="w-4 h-4" />
            Nuevo comunicado
          </Link>
        </div>

        {/* Estado de carga */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3 text-red-700">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Lista vacía */}
        {!loading && !error && broadcasts.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Sin comunicados todavía</h3>
            <p className="text-gray-500 mb-6 text-sm">
              Enviá tu primer comunicado a los jugadores del club.
            </p>
            <Link
              href={`/panel/${slug}/comunicados/nuevo`}
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
            >
              <Plus className="w-4 h-4" />
              Crear primer comunicado
            </Link>
          </div>
        )}

        {/* Lista de comunicados */}
        {!loading && !error && broadcasts.length > 0 && (
          <div className="space-y-3">
            {broadcasts.map(b => (
              <div
                key={b.id}
                className="bg-white rounded-xl border border-gray-200 p-5 hover:border-blue-200 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {b.estado === 'sent' && <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />}
                      {b.estado === 'failed' && <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />}
                      {b.estado === 'draft' && <Clock className="w-4 h-4 text-gray-400 flex-shrink-0" />}
                      <h3 className="font-semibold text-gray-900 truncate">{b.titulo}</h3>
                    </div>
                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{b.mensaje}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {SEGMENTO_LABELS[b.segmento]}
                      </span>
                      <span>{CANAL_LABELS[b.canal]}</span>
                      <span>Enviado: {formatDate(b.enviado_at)}</span>
                    </div>
                  </div>

                  {/* Stats de entrega */}
                  {b.estado === 'sent' && b.total_destinatarios > 0 && (
                    <div className="text-right flex-shrink-0">
                      <div className="text-2xl font-bold text-green-600">
                        {deliveryRate(b)}%
                      </div>
                      <div className="text-xs text-gray-400">
                        {b.total_entregados}/{b.total_destinatarios} entregados
                      </div>
                    </div>
                  )}

                  {b.estado === 'draft' && (
                    <span className="flex-shrink-0 text-xs bg-gray-100 text-gray-500 px-2.5 py-1 rounded-full font-medium">
                      Borrador
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
