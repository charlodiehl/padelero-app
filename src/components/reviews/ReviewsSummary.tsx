'use client'

import { Star } from 'lucide-react'
import type { ReviewsSummary as ReviewsSummaryType } from '@/types/reviews'

interface ReviewsSummaryProps {
  summary: ReviewsSummaryType
}

const ASPECT_LABELS = [
  { key: 'avg_instalaciones', label: 'Instalaciones' },
  { key: 'avg_atencion', label: 'Atención' },
  { key: 'avg_precio', label: 'Precio' },
  { key: 'avg_estacionamiento', label: 'Estacionamiento' },
]

function StarBar({ count, total }: { count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0
  return (
    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
      <div
        className="h-full bg-yellow-400 rounded-full transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

function AspectBar({ value, label }: { value: number | null; label: string }) {
  if (value == null) return null
  const pct = (value / 5) * 100
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-gray-600">
        <span>{label}</span>
        <span className="font-medium">{value.toFixed(1)}</span>
      </div>
      <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div className="h-full bg-primary-500 rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function ReviewsSummary({ summary }: ReviewsSummaryProps) {
  const { total_reviews, rating_promedio } = summary

  const distribution = [
    { stars: 5, count: summary.estrellas_5 },
    { stars: 4, count: summary.estrellas_4 },
    { stars: 3, count: summary.estrellas_3 },
    { stars: 2, count: summary.estrellas_2 },
    { stars: 1, count: summary.estrellas_1 },
  ]

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h3 className="font-semibold text-gray-900 mb-4">Calificación del club</h3>

      <div className="flex gap-6 mb-5">
        {/* Promedio grande */}
        <div className="text-center">
          <div className="text-5xl font-bold text-gray-900">{rating_promedio.toFixed(1)}</div>
          <div className="flex justify-center mt-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`w-4 h-4 ${
                  s <= Math.round(rating_promedio)
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'fill-gray-200 text-gray-200'
                }`}
              />
            ))}
          </div>
          <div className="text-xs text-gray-500 mt-1">{total_reviews} reseñas</div>
        </div>

        {/* Barras por estrella */}
        <div className="flex-1 space-y-1.5">
          {distribution.map(({ stars, count }) => (
            <div key={stars} className="flex items-center gap-2 text-xs text-gray-600">
              <span className="w-3 text-right">{stars}</span>
              <Star className="w-3 h-3 fill-yellow-400 text-yellow-400 flex-shrink-0" />
              <StarBar count={count} total={total_reviews} />
              <span className="w-5 text-right">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Aspectos */}
      <div className="space-y-2.5 border-t border-gray-100 pt-4">
        {ASPECT_LABELS.map(({ key, label }) => (
          <AspectBar
            key={key}
            value={summary[key as keyof ReviewsSummaryType] as number | null}
            label={label}
          />
        ))}
      </div>
    </div>
  )
}
