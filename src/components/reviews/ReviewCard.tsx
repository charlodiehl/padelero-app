'use client'

import { useState } from 'react'
import { Flag, MessageSquare } from 'lucide-react'
import { StarRating } from './StarRating'
import type { ClubReview } from '@/types/reviews'

interface ReviewCardProps {
  review: ClubReview
  onFlag?: (reviewId: string) => void
}

const ASPECT_LABELS: Record<string, string> = {
  instalaciones: 'Instalaciones',
  atencion: 'Atención',
  precio: 'Precio',
  estacionamiento: 'Estacionamiento',
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('es-AR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function getUserLabel(review: ClubReview) {
  if (review.users?.email) {
    const [local] = review.users.email.split('@')
    return local.length > 12 ? local.slice(0, 10) + '…' : local
  }
  return 'Jugador anónimo'
}

export function ReviewCard({ review, onFlag }: ReviewCardProps) {
  const [showFlag, setShowFlag] = useState(false)

  const aspects = Object.entries(review.aspectos ?? {}).filter(([, v]) => v != null && v > 0)

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm">
              {getUserLabel(review)[0].toUpperCase()}
            </div>
            <span className="text-sm font-medium text-gray-800">{getUserLabel(review)}</span>
          </div>
          <div className="flex items-center gap-2">
            <StarRating value={review.rating} size="sm" readonly />
            <span className="text-xs text-gray-500">{formatDate(review.created_at)}</span>
          </div>
        </div>
        {onFlag && (
          <button
            onClick={() => {
              setShowFlag(true)
              onFlag(review.id)
            }}
            title="Reportar reseña"
            className="text-gray-400 hover:text-red-400 transition-colors p-1"
          >
            <Flag className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Título y cuerpo */}
      {review.titulo && (
        <h4 className="font-semibold text-gray-900">{review.titulo}</h4>
      )}
      <p className="text-gray-700 text-sm leading-relaxed">{review.cuerpo}</p>

      {/* Aspectos */}
      {aspects.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {aspects.map(([key, val]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded-full"
            >
              {ASPECT_LABELS[key] ?? key}
              <span className="font-semibold text-primary-600">{val}/5</span>
            </span>
          ))}
        </div>
      )}

      {/* Respuesta del club */}
      {review.respuesta_club && (
        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mt-2">
          <div className="flex items-center gap-1.5 mb-1">
            <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-xs font-semibold text-blue-700">Respuesta del club</span>
            {review.respuesta_at && (
              <span className="text-xs text-blue-500 ml-auto">
                {formatDate(review.respuesta_at)}
              </span>
            )}
          </div>
          <p className="text-sm text-blue-800">{review.respuesta_club}</p>
        </div>
      )}

      {showFlag && (
        <p className="text-xs text-red-500">Reseña reportada. Gracias por avisarnos.</p>
      )}
    </div>
  )
}
