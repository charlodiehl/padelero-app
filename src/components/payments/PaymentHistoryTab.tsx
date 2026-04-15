'use client'

import { useEffect, useState } from 'react'
import { CheckCircle, Clock, RefreshCw, XCircle, Download, ChevronDown, ChevronUp, Filter } from 'lucide-react'
import type { PaymentHistory, PaymentsSummary, PaymentsFilter, PaymentEstado } from '@/types/payments'
import RefundModal from './RefundModal'

const ESTADO_ICON: Record<PaymentEstado, JSX.Element> = {
  paid:     <CheckCircle className="w-4 h-4 text-green-500" />,
  pending:  <Clock className="w-4 h-4 text-yellow-500" />,
  refunded: <RefreshCw className="w-4 h-4 text-blue-500" />,
  failed:   <XCircle className="w-4 h-4 text-red-500" />,
}

const ESTADO_LABEL: Record<PaymentEstado, string> = {
  paid: 'Pagado', pending: 'Pendiente', refunded: 'Reembolsado', failed: 'Fallido',
}

interface Props {
  userId: string
}

export default function PaymentHistoryTab({ userId }: Props) {
  const [pagos, setPagos] = useState<PaymentHistory[]>([])
  const [summary, setSummary] = useState<PaymentsSummary | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [refundTarget, setRefundTarget] = useState<PaymentHistory | null>(null)
  const [filter, setFilter] = useState<PaymentsFilter>({})
  const [showFilter, setShowFilter] = useState(false)

  const perPage = 10

  async function fetchPagos() {
    setLoading(true)
    const params = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
      ...(filter.desde   && { desde: filter.desde }),
      ...(filter.hasta   && { hasta: filter.hasta }),
      ...(filter.club_id && { club_id: filter.club_id }),
      ...(filter.concepto && { concepto: filter.concepto }),
      ...(filter.estado  && { estado: filter.estado }),
    })
    const res = await fetch(`/api/users/me/payments?${params}`, {
      headers: { 'x-user-id': userId },
    })
    const json = await res.json()
    setPagos(json.data ?? [])
    setTotal(json.meta?.total ?? 0)
    setLoading(false)
  }

  async function fetchSummary() {
    const res = await fetch('/api/users/me/payments/summary', {
      headers: { 'x-user-id': userId },
    })
    setSummary(await res.json())
  }

  useEffect(() => { fetchPagos(); fetchSummary() }, [page, filter])

  function handleRefundDone() {
    setRefundTarget(null)
    fetchPagos()
  }

  const totalPages = Math.ceil(total / perPage)

  return (
    <div className="space-y-6">
      {/* Resumen del período */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Este mes', value: summary.total_mes_ars, sub: `${summary.cantidad_reservas_mes} reservas` },
            { label: 'Este año', value: summary.total_anio_ars },
            { label: 'Total histórico', value: summary.total_todo_ars },
          ].map(({ label, value, sub }) => (
            <div key={label} className="bg-green-50 rounded-xl p-4">
              <p className="text-xs text-gray-500">{label}</p>
              <p className="text-xl font-bold text-green-700">
                ${value.toLocaleString('es-AR')}
              </p>
              {sub && <p className="text-xs text-gray-400">{sub}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Filtros */}
      <div>
        <button
          onClick={() => setShowFilter(v => !v)}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <Filter className="w-4 h-4" />
          Filtros
          {showFilter ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
        {showFilter && (
          <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-gray-500">Desde</label>
              <input type="date" className="w-full border rounded-lg px-2 py-1 text-sm"
                value={filter.desde ?? ''} onChange={e => setFilter(f => ({ ...f, desde: e.target.value || undefined }))} />
            </div>
            <div>
              <label className="text-xs text-gray-500">Hasta</label>
              <input type="date" className="w-full border rounded-lg px-2 py-1 text-sm"
                value={filter.hasta ?? ''} onChange={e => setFilter(f => ({ ...f, hasta: e.target.value || undefined }))} />
            </div>
            <div>
              <label className="text-xs text-gray-500">Tipo</label>
              <select className="w-full border rounded-lg px-2 py-1 text-sm"
                value={filter.concepto ?? ''} onChange={e => setFilter(f => ({ ...f, concepto: e.target.value || undefined }))}>
                <option value="">Todos</option>
                <option value="reserva">Reserva</option>
                <option value="membresia">Membresía</option>
                <option value="torneo">Torneo</option>
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500">Estado</label>
              <select className="w-full border rounded-lg px-2 py-1 text-sm"
                value={filter.estado ?? ''} onChange={e => setFilter(f => ({ ...f, estado: (e.target.value as PaymentEstado) || undefined }))}>
                <option value="">Todos</option>
                <option value="paid">Pagado</option>
                <option value="pending">Pendiente</option>
                <option value="refunded">Reembolsado</option>
                <option value="failed">Fallido</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Lista de pagos */}
      {loading ? (
        <div className="text-center py-12 text-gray-400">Cargando pagos…</div>
      ) : pagos.length === 0 ? (
        <div className="text-center py-12 text-gray-400">No hay pagos para mostrar.</div>
      ) : (
        <div className="space-y-2">
          {pagos.map(pago => {
            const isOpen = expanded === pago.id
            const refund = pago.refund_requests?.[0]
            const esElegibleReembolso =
              pago.estado === 'paid' &&
              !refund &&
              pago.concepto === 'reserva'

            return (
              <div key={pago.id} className="border rounded-xl overflow-hidden">
                {/* Cabecera del card */}
                <button
                  onClick={() => setExpanded(isOpen ? null : pago.id)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 text-left"
                >
                  <div className="flex items-center gap-3">
                    {ESTADO_ICON[pago.estado]}
                    <div>
                      <p className="font-medium text-sm capitalize">{pago.concepto}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(pago.created_at).toLocaleDateString('es-AR')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-green-700">
                      ${(pago.monto_ars - pago.monto_descuento_ars).toLocaleString('es-AR')}
                    </span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                  </div>
                </button>

                {/* Detalle expandido */}
                {isOpen && (
                  <div className="border-t px-4 py-4 bg-gray-50 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-gray-500">Estado:</span> <span>{ESTADO_LABEL[pago.estado]}</span></div>
                      <div><span className="text-gray-500">Método:</span> <span>{pago.metodo_pago ?? '—'}</span></div>
                      <div><span className="text-gray-500">ID transacción:</span> <span className="font-mono text-xs">{pago.mp_payment_id ?? pago.id.slice(0, 8)}</span></div>
                      {pago.monto_descuento_ars > 0 && (
                        <div><span className="text-gray-500">Descuento:</span> <span>-${pago.monto_descuento_ars.toLocaleString('es-AR')}</span></div>
                      )}
                    </div>

                    {refund && (
                      <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm">
                        <span className="font-medium">Reembolso solicitado:</span>{' '}
                        {refund.estado === 'pending' && 'Pendiente de aprobación del club'}
                        {refund.estado === 'approved' && `Aprobado — $${refund.monto_reembolso_ars?.toLocaleString('es-AR')}`}
                        {refund.estado === 'rejected' && 'Rechazado por el club'}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <a
                        href={`/api/payments/${pago.id}/receipt`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-green-700 hover:underline"
                      >
                        <Download className="w-4 h-4" />
                        Descargar comprobante
                      </a>
                      {esElegibleReembolso && (
                        <button
                          onClick={() => setRefundTarget(pago)}
                          className="ml-4 text-sm text-red-600 hover:underline"
                        >
                          Solicitar reembolso
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
            className="px-3 py-1 text-sm border rounded-lg disabled:opacity-40">Anterior</button>
          <span className="px-3 py-1 text-sm">{page} / {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
            className="px-3 py-1 text-sm border rounded-lg disabled:opacity-40">Siguiente</button>
        </div>
      )}

      {/* Modal de reembolso */}
      {refundTarget && (
        <RefundModal
          pago={refundTarget}
          userId={userId}
          onClose={() => setRefundTarget(null)}
          onSuccess={handleRefundDone}
        />
      )}
    </div>
  )
}
