'use client'

import { useState } from 'react'
import { X, AlertCircle } from 'lucide-react'
import type { PaymentHistory } from '@/types/payments'

const MOTIVOS = [
  'No puedo asistir',
  'Problema de salud',
  'Cancelación del club',
  'Error en la reserva',
  'Otro',
]

interface Props {
  pago: PaymentHistory
  userId: string
  onClose: () => void
  onSuccess: () => void
}

export default function RefundModal({ pago, userId, onClose, onSuccess }: Props) {
  const [motivo, setMotivo] = useState('')
  const [detalleLibre, setDetalleLibre] = useState('')
  const [step, setStep] = useState<'form' | 'confirm' | 'done'>('form')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const montoReembolso = pago.monto_ars - pago.monto_descuento_ars
  const motivoFinal = motivo === 'Otro' && detalleLibre ? `Otro: ${detalleLibre}` : motivo

  async function handleSubmit() {
    if (!motivoFinal) return
    setLoading(true)
    setError(null)
    const res = await fetch(`/api/payments/${pago.id}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': userId },
      body: JSON.stringify({ motivo: motivoFinal }),
    })
    setLoading(false)
    if (!res.ok) {
      const json = await res.json()
      setError(json.error ?? 'Error al solicitar reembolso')
      setStep('form')
      return
    }
    setStep('done')
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="font-semibold text-lg">Solicitar reembolso</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          {step === 'form' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Monto a reembolsar:{' '}
                <span className="font-bold text-green-700">
                  ${montoReembolso.toLocaleString('es-AR')} ARS
                </span>
              </p>

              <div>
                <label className="block text-sm font-medium mb-2">¿Por qué querés el reembolso?</label>
                <div className="space-y-2">
                  {MOTIVOS.map(m => (
                    <label key={m} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="motivo"
                        value={m}
                        checked={motivo === m}
                        onChange={() => setMotivo(m)}
                        className="accent-green-600"
                      />
                      <span className="text-sm">{m}</span>
                    </label>
                  ))}
                </div>
              </div>

              {motivo === 'Otro' && (
                <textarea
                  placeholder="Describí el motivo…"
                  value={detalleLibre}
                  onChange={e => setDetalleLibre(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm resize-none"
                  rows={3}
                />
              )}

              {error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-lg px-3 py-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </div>
              )}

              <button
                disabled={!motivo || (motivo === 'Otro' && !detalleLibre)}
                onClick={() => setStep('confirm')}
                className="w-full bg-red-600 text-white rounded-xl py-3 font-medium disabled:opacity-40 hover:bg-red-700"
              >
                Continuar
              </button>
            </div>
          )}

          {step === 'confirm' && (
            <div className="space-y-4">
              <div className="bg-yellow-50 rounded-xl p-4 text-sm">
                <p className="font-medium mb-1">Confirmá tu solicitud</p>
                <p className="text-gray-600 mb-1">Motivo: {motivoFinal}</p>
                <p className="text-gray-600 mb-1">
                  Monto: <strong>${montoReembolso.toLocaleString('es-AR')} ARS</strong>
                </p>
                <p className="text-gray-500 text-xs mt-2">
                  El reembolso se procesará en 3–5 días hábiles una vez aprobado por el club.
                  Te avisaremos por WhatsApp y notificación cuando cambie el estado.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep('form')}
                  className="flex-1 border rounded-xl py-3 text-sm font-medium hover:bg-gray-50"
                >
                  Volver
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 bg-red-600 text-white rounded-xl py-3 text-sm font-medium disabled:opacity-40 hover:bg-red-700"
                >
                  {loading ? 'Solicitando…' : 'Confirmar reembolso'}
                </button>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="text-center py-4 space-y-3">
              <div className="text-4xl">✅</div>
              <p className="font-semibold">Solicitud enviada</p>
              <p className="text-sm text-gray-500">
                Tu solicitud fue enviada al club. Te notificaremos cuando sea procesada.
              </p>
              <button
                onClick={onSuccess}
                className="w-full bg-green-600 text-white rounded-xl py-3 font-medium hover:bg-green-700"
              >
                Cerrar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
