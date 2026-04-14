'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'

interface StarRatingProps {
  value: number
  onChange?: (value: number) => void
  size?: 'sm' | 'md' | 'lg'
  readonly?: boolean
}

const sizeMap = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
}

export function StarRating({ value, onChange, size = 'md', readonly = false }: StarRatingProps) {
  const [hovered, setHovered] = useState(0)
  const starSize = sizeMap[size]
  const display = hovered || value

  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={readonly ? 'cursor-default' : 'cursor-pointer'}
          aria-label={`${star} estrella${star > 1 ? 's' : ''}`}
        >
          <Star
            className={`${starSize} transition-colors ${
              star <= display
                ? 'fill-yellow-400 text-yellow-400'
                : 'fill-gray-200 text-gray-200'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

interface RatingDisplayProps {
  rating: number
  total?: number
  size?: 'sm' | 'md' | 'lg'
  showNumber?: boolean
}

export function RatingDisplay({ rating, total, size = 'sm', showNumber = true }: RatingDisplayProps) {
  return (
    <div className="flex items-center gap-1.5">
      <StarRating value={Math.round(rating)} size={size} readonly />
      {showNumber && (
        <span className="text-sm font-semibold text-gray-800">
          {rating.toFixed(1)}
        </span>
      )}
      {total !== undefined && (
        <span className="text-sm text-gray-500">({total} reseñas)</span>
      )}
    </div>
  )
}
