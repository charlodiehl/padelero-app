'use client'

import { useState } from 'react'
import { X, MapPin, Clock, Users, Zap, MessageSquare, CheckSquare } from 'lucide-react'
import { CreatePartyPostPayload } from '@/types/party'

interface CreatePartyModalProps {
  onClose: () => void
  onCreated: () => void
  token: string
}

const CIUDADES = ['Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'La Plata', 'Mar del Plata']

export default function CreatePartyModal({ onClose, onCreated, token }: CreatePartyModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [form, setForm] = useState<Partial<CreatePartyPostPayload>>({
    ciudad: '',
    zona: '',
    fecha: '',
    hora_inicio: '',
    hora_fin: '',
    jugadores_necesarios: 1,
    aprobacion_manual: false,
    mensaje: '',
  })

  const set = (k: keyof CreatePartyPostPayload, v: unknown) =>
    setForm((prev) => ({ ...prev, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!form.ciudad || !form.fecha || !form.hora_inicio || !form.hora_fin) {
      setError('Completá todos los campos obligatorios.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/party-posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || 'Error al crear la publicación')
        return
      }
      onCreated()
    } catch {
      setError('Error de conexión. Intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-0 sm:px-4">
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl overflow-y-auto max-h-[92dvh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b">
          <h2 className="text-lg font-bold text-gray-900">Publicar búsqueda de partido</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
          {/* Ciudad / Zona */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                <MapPin className="w-3.5 h-3.5 inline mr-1" />Ciudad *
              </label>
              <select
                required
                value={form.ciudad}
                onChange={(e) => set('ciudad', e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Seleccioná</option>
                {CIUDADES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Barrio / Zona</label>
              <input
                type="text"
                placeholder="Ej: Palermo"
                value={form.zona || ''}
                onChange={(e) => set('zona', e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* Fecha */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              <Clock className="w-3.5 h-3.5 inline mr-1" />Fecha *
            </label>
            <input
              type="date"
              required
              min={new Date().toISOString().split('T')[0]}
              value={form.fecha}
              onChange={(e) => set('fecha', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          {/* Horario */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Hora inicio *</label>
              <input
                type="time"
                required
                value={form.hora_inicio}
                onChange={(e) => set('hora_inicio', e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Hora fin *</label>
              <input
                type="time"
                required
                value={form.hora_fin}
                onChange={(e) => set('hora_fin', e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* Jugadores que faltan */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">
              <Users className="w-3.5 h-3.5 inline mr-1" />¿Cuántos jugadores te faltan? *
            </label>
            <div className="flex gap-2">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => set('jugadores_necesarios', n as 1 | 2 | 3)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold border-2 transition-colors ${
                    form.jugadores_necesarios === n
                      ? 'border-primary-600 bg-primary-50 text-primary-700'
                      : 'border-gray-200 text-gray-600 hover:border-primary-300'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Nivel ELO */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-2">
              <Zap className="w-3.5 h-3.5 inline mr-1" />Nivel ELO (opcional)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                placeholder="Mínimo"
                min={0}
                value={form.nivel_elo_min || ''}
                onChange={(e) => set('nivel_elo_min', e.target.value ? parseInt(e.target.value) : undefined)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              <input
                type="number"
                placeholder="Máximo"
                min={0}
                value={form.nivel_elo_max || ''}
                onChange={(e) => set('nivel_elo_max', e.target.value ? parseInt(e.target.value) : undefined)}
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          {/* Mensaje */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              <MessageSquare className="w-3.5 h-3.5 inline mr-1" />Mensaje libre
            </label>
            <textarea
              rows={2}
              placeholder='Ej: "Tenemos cancha en Club Norte, buscamos el 4to"'
              value={form.mensaje || ''}
              onChange={(e) => set('mensaje', e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
            />
          </div>

          {/* Aprobación manual */}
          <label className="flex items-center gap-2.5 cursor-pointer">
            <div
              onClick={() => set('aprobacion_manual', !form.aprobacion_manual)}
              className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-colors ${
                form.aprobacion_manual
                  ? 'bg-primary-600 border-primary-600'
                  : 'border-gray-300'
              }`}
            >
              {form.aprobacion_manual && <CheckSquare className="w-3.5 h-3.5 text-white" />}
            </div>
            <span className="text-sm text-gray-700">Aprobar manualmente a cada jugador</span>
          </label>

          {/* Error */}
          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 text-white py-3 rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors disabled:opacity-60 mt-2"
          >
            {loading ? 'Publicando...' : 'Publicar búsqueda'}
          </button>
        </form>
      </div>
    </div>
  )
}
