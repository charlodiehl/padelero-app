'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { StarRating } from './StarRating'
import type { ReviewFormData } from '@/types/reviews'

interface ReviewFormProps {
  clubId: string
  reservaId: string
  clubName: string
  onSuccess?: () => void
  onCancel?: () => void
}

const ASPECTS = [
  { key: 'instalaciones', label: 'Instalaciones' },
  { key: 'atencion', label: 'Atención al cliente' },
  { key: 'precio', label: 'Relación precio/calidad' },
  { key: 'estacionamiento', label: 'Estacionamiento' },
]

export function ReviewForm({ clubId, reservaId, clubName, onSuccess, onCancel }: ReviewFormProps) {
  const [form, setForm] = useState<ReviewFormData>({
    reserva_id: reservaId,
    rating: 0,
    titulo: '',
    cuerpo: '',
    aspectos: {},
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.rating === 0) {
      setError('Por favor seleccioná una calificación')
      return
    }
    if (!form.cuerpo.trim()) {
      setError('Por favor escribí tu reseña')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(`/api/clubs/${clubId}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al enviar la reseña')
      onSuccess?.()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error inesperado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h3 className="font-semibold text-gray-900 mb-1">
          Calificá tu experiencia en {clubName}
        </h3>
        <p className="text-sm text-gray-500">Tu opinión ayuda a otros jugadores</p>
      </div>

      {/* Rating general */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-gray-700">Calificación general *</label>
        <StarRating
          value={form.rating}
          onChange={(v) => setForm((f) => ({ ...f, rating: v }))}
          size="lg"
        />
      </div>

      {/* Aspectos específicos */}
      <div className="space-y-3">
        <label className="text-sm font-medium text-gray-700">Aspectos (opcional)</label>
        <div className="grid grid-cols-2 gap-3">
          {ASPECTS.map(({ key, label }) => (
            <div key={key} className="space-y-1">
              <span className="text-xs text-gray-600">{label}</span>
              <StarRating
                value={form.aspectos?.[key as keyof typeof form.aspectos] ?? 0}
                onChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    aspectos: { ...f.aspectos, [key]: v },
                  }))
                }
                size="sm"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Título */}
      <div className="space-y-1.5">
        <label htmlFor="titulo" className="text-sm font-medium text-gray-700">
          Título (opcional)
        </label>
        <input
          id="titulo"
          type="text"
          value={form.titulo}
          onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
          placeholder="Resumí tu experiencia en una frase"
          maxLength={100}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {/* Cuerpo */}
      <div className="space-y-1.5">
        <label htmlFor="cuerpo" className="text-sm font-medium text-gray-700">
          Tu reseña *
        </label>
        <textarea
          id="cuerpo"
          value={form.cuerpo}
          onChange={(e) => setForm((f) => ({ ...f, cuerpo: e.target.value }))}
          placeholder="Contá cómo fue tu experiencia: las canchas, la atención, el ambiente..."
          rows={4}
          maxLength={1000}
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
        />
        <p className="text-xs text-gray-400 text-right">{form.cuerpo.length}/1000</p>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      <div className="flex gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 border border-gray-300 text-gray-700 rounded-lg py-2.5 text-sm font-medium hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={loading}
          className="flex-1 bg-primary-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          {loading ? 'Enviando…' : 'Publicar reseña'}
        </button>
      </div>
    </form>
  )
}
