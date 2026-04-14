'use client'

import { useState } from 'react'

const DIAS_SEMANA = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
]

export interface RecurringConfig {
  enabled: boolean
  duracionSemanas: number | null // null = indefinido
}

interface Props {
  diaSeleccionado?: number // dia_semana derivado de la fecha elegida
  onChange: (config: RecurringConfig) => void
}

export default function RecurringBookingToggle({ diaSeleccionado, onChange }: Props) {
  const [enabled, setEnabled] = useState(false)
  const [duracion, setDuracion] = useState<number | null>(null)

  function handleToggle() {
    const next = !enabled
    setEnabled(next)
    onChange({ enabled: next, duracionSemanas: next ? duracion : null })
  }

  function handleDuracion(val: string) {
    const parsed = val === 'indefinido' ? null : parseInt(val, 10)
    setDuracion(parsed)
    if (enabled) {
      onChange({ enabled: true, duracionSemanas: parsed })
    }
  }

  return (
    <div className="border border-gray-200 rounded-xl p-4 bg-gray-50">
      {/* Toggle principal */}
      <button
        type="button"
        onClick={handleToggle}
        className="flex items-center gap-3 w-full text-left"
      >
        {/* Switch visual */}
        <div
          className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
            enabled ? 'bg-green-500' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
              enabled ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </div>

        <div>
          <p className="font-semibold text-gray-900 text-sm">Turno fijo semanal</p>
          {diaSeleccionado !== undefined ? (
            <p className="text-xs text-gray-500">
              Se repite todos los {DIAS_SEMANA[diaSeleccionado]?.label.toLowerCase()}
            </p>
          ) : (
            <p className="text-xs text-gray-500">Reserva recurrente cada semana</p>
          )}
        </div>

        {/* Badge */}
        {enabled && (
          <span className="ml-auto bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full">
            Activo
          </span>
        )}
      </button>

      {/* Opciones adicionales cuando está activado */}
      {enabled && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Duración del turno fijo
          </label>
          <select
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
            value={duracion === null ? 'indefinido' : String(duracion)}
            onChange={(e) => handleDuracion(e.target.value)}
          >
            <option value="indefinido">Indefinido (hasta que cancele)</option>
            <option value="4">4 semanas (1 mes)</option>
            <option value="8">8 semanas (2 meses)</option>
            <option value="12">12 semanas (3 meses)</option>
            <option value="24">24 semanas (6 meses)</option>
          </select>

          <p className="mt-2 text-xs text-gray-500">
            Podés pausar o cancelar el turno fijo en cualquier momento desde tu perfil.
          </p>
        </div>
      )}
    </div>
  )
}
