'use client'

import { useEffect, useState } from 'react'
import { CheckCircle, XCircle, Clock } from 'lucide-react'
import type { RefundRequest, RefundEstado } from '@/types/payments'

const TABS: { estado: RefundEstado | 'all'; label: string }[] = [
  { estado: 'pending', label: 'Pendientes' },
  { estado: 'approved', label: 'Aprobados' },
  { estado: 'rejected', label: 'Rechazados' },
]

interface Props {
  clubId: string
  userId: string
}

export default function ClubRefundsDashboard({ clubId, userId }: Props) {
  const [tab, setTab] = useState<RefundEstado>('pending')
  const [refunds, setRefunds] = useState<RefundRequest[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [procesando, setProcesando] = useState<string | null>(null)
  const [nota, setNota] = useState<Record<string, string>>({})
  const [page, setPage] = useState(1)

  const perPage = 20

  async function fetchRefunds() {
    setLoading(true)
    const params = new URLSearchParams({ estado: tab, page: String(page), per_page: String(perPage) })
    const res = await fetch(`/api/clubs/${clubId}/refunds?${params}`, {
      headers: { 'x-user-id': userId },
    })
    const json = await res.json()
    setRefunds(json.data ?? [])
    setTotal(json.meta?.total ?? 0)
    setLoading(false)
  }

  useEffect(() => { fetchRefunds() }, [tab, page])

  async function handleAction(refundId: string, estado: 'approved' | 'rejected') {
    setProcesando(refundId)
    const res = await fetch(`/api/refunds/${refundId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
      body: JSON.stringify({ estado, nota_club: nota[refundId] ?? '' }),
    })
    setProcesando(null)
    if (res.ok) {
      fetchRefunds()
    } else {
      const json = await res.json()
      alert(json.error ?? 'Error al procesar el reembolso')
    }
  }

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">Solicitudes de reembolso</h2>

      {/* Tabs */}
      <div className="flex gap-1 border-b">
        {TABS.map(t => (
          <button
            key={t.estado}
            onClick={() => { setTab(t.estado as RefundEstado); setPage(1) }}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              tab === t.estado
                ? 'border-green-600 text-green-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Cargando…</div>
      ) : refunds.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          No hay solicitudes {tab === 'pending' ? 'pendientes' : tab === 'approved' ? 'aprobadas' : 'rechazadas'}.
        </div>
      ) : (
        <div className="space-y-3">
          {refunds.map(r => {
            const pago = r.payment as any
            const reserva = pago?.reservas
            const monto = r.monto_reembolso_ars ?? (pago ? pago.monto_ars - pago.monto_descuento_ars : 0)

            return (
              <div key={r.id} className="border rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {r.estado === 'pending' && <Clock className="w-4 h-4 text-yellow-500" />}
                      {r.estado === 'approved' && <CheckCircle className="w-4 h-4 text-green-500" />}
                      {r.estado === 'rejected' && <XCircle className="w-4 h-4 text-red-500" />}
                      <span className="font-medium text-sm">{r.usuario?.email ?? r.usuario_id}</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      <span className="font-medium">Motivo:</span> {r.motivo}
                    </p>
                    {reserva && (
                      <p className="text-xs text-gray-400">
                        Reserva: {reserva.fecha} {reserva.hora_inicio}–{reserva.hora_fin}
                        {reserva.canchas ? ` · ${reserva.canchas.nombre}` : ''}
                      </p>
                    )}
                    <p className="text-xs text-gray-400">
                      Solicitado: {new Date(r.created_at).toLocaleDateString('es-AR')}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-green-700">
                      ${Number(monto).toLocaleString('es-AR')}
                    </span>
                    <p className="text-xs text-gray-400">ARS</p>
                  </div>
                </div>

                {r.estado === 'pending' && (
                  <div className="space-y-2">
                    <textarea
                      placeholder="Nota para el jugador (opcional)…"
                      value={nota[r.id] ?? ''}
                      onChange={e => setNota(prev => ({ ...prev, [r.id]: e.target.value }))}
                      className="w-full border rounded-lg px-3 py-2 text-sm resize-none"
                      rows={2}
                    />
                    <div className="flex gap-2">
                      <button
                        disabled={procesando === r.id}
                        onClick={() => handleAction(r.id, 'approved')}
                        className="flex-1 bg-green-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-green-700 disabled:opacity-40"
                      >
                        {procesando === r.id ? 'Procesando…' : 'Aprobar reembolso'}
                      </button>
                      <button
                        disabled={procesando === r.id}
                        onClick={() => handleAction(r.id, 'rejected')}
                        className="flex-1 border border-red-300 text-red-600 rounded-lg py-2 text-sm font-medium hover:bg-red-50 disabled:opacity-40"
                      >
                        Rechazar
                      </button>
                    </div>
                  </div>
                )}

                {r.nota_club && r.estado !== 'pending' && (
                  <p className="text-sm text-gray-500 italic">Nota: {r.nota_club}</p>
                )}
                {r.procesado_at && r.estado !== 'pending' && (
                  <p className="text-xs text-gray-400">
                    Procesado: {new Date(r.procesado_at).toLocaleDateString('es-AR')}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
            className="px-3 py-1 text-sm border rounded-lg disabled:opacity-40">Anterior</button>
          <span className="px-3 py-1 text-sm">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
            className="px-3 py-1 text-sm border rounded-lg disabled:opacity-40">Siguiente</button>
        </div>
      )}
    </div>
  )
}
