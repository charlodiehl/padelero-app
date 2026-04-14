'use client'

import { useState, useEffect, useCallback } from 'react'
import { Loader2, ChevronDown } from 'lucide-react'
import { ReviewCard } from './ReviewCard'
import { ReviewsSummary } from './ReviewsSummary'
import { ReviewForm } from './ReviewForm'
import type { ClubReview, ReviewsSummary as ReviewsSummaryType } from '@/types/reviews'

interface ClubReviewsSectionProps {
  clubId: string
  clubName: string
  /** ID de reserva completada del usuario actual (si tiene) */
  reservaIdParaReseñar?: string
}

type SortOption = 'recent' | 'highest' | 'lowest'

const SORT_LABELS: Record<SortOption, string> = {
  recent: 'Más recientes',
  highest: 'Mayor calificación',
  lowest: 'Menor calificación',
}

export function ClubReviewsSection({
  clubId,
  clubName,
  reservaIdParaReseñar,
}: ClubReviewsSectionProps) {
  const [summary, setSummary] = useState<ReviewsSummaryType | null>(null)
  const [reviews, setReviews] = useState<ClubReview[]>([])
  const [sort, setSort] = useState<SortOption>('recent')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const LIMIT = 10

  const fetchSummary = useCallback(async () => {
    const res = await fetch(`/api/clubs/${clubId}/reviews/summary`)
    if (res.ok) {
      const data = await res.json()
      setSummary(data)
    }
  }, [clubId])

  const fetchReviews = useCallback(
    async (p: number, s: SortOption, append = false) => {
      const res = await fetch(
        `/api/clubs/${clubId}/reviews?page=${p}&limit=${LIMIT}&sort=${s}`
      )
      if (!res.ok) return
      const data = await res.json()
      setReviews((prev) => (append ? [...prev, ...data.reviews] : data.reviews))
      setTotal(data.pagination.total)
    },
    [clubId]
  )

  useEffect(() => {
    setLoading(true)
    Promise.all([fetchSummary(), fetchReviews(1, sort)]).finally(() => setLoading(false))
  }, [fetchSummary, fetchReviews, sort])

  async function handleSortChange(newSort: SortOption) {
    setSort(newSort)
    setPage(1)
  }

  async function handleLoadMore() {
    const nextPage = page + 1
    setLoadingMore(true)
    await fetchReviews(nextPage, sort, true)
    setPage(nextPage)
    setLoadingMore(false)
  }

  async function handleFlag(reviewId: string) {
    await fetch(`/api/reviews/${reviewId}/flag`, { method: 'POST' })
  }

  function handleReviewSuccess() {
    setShowForm(false)
    setPage(1)
    fetchSummary()
    fetchReviews(1, sort)
  }

  const hasMore = reviews.length < total

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">
          Reseñas
          {summary && summary.total_reviews > 0 && (
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({summary.total_reviews})
            </span>
          )}
        </h2>
        {reservaIdParaReseñar && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="text-sm bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors font-medium"
          >
            Escribir reseña
          </button>
        )}
      </div>

      {/* Formulario de nueva reseña */}
      {showForm && reservaIdParaReseñar && (
        <div className="border border-gray-200 rounded-xl p-5">
          <ReviewForm
            clubId={clubId}
            reservaId={reservaIdParaReseñar}
            clubName={clubName}
            onSuccess={handleReviewSuccess}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        </div>
      ) : (
        <>
          {/* Summary widget */}
          {summary && summary.total_reviews > 0 && (
            <ReviewsSummary summary={summary} />
          )}

          {summary && summary.total_reviews === 0 && !showForm && (
            <div className="text-center py-10 text-gray-500">
              <p className="text-lg font-medium mb-1">Sin reseñas todavía</p>
              <p className="text-sm">
                {reservaIdParaReseñar
                  ? '¡Sé el primero en dejar tu opinión!'
                  : 'Todavía nadie reseñó este club.'}
              </p>
            </div>
          )}

          {/* Ordenamiento */}
          {reviews.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">Ordenar:</span>
              <div className="flex gap-2 flex-wrap">
                {(Object.keys(SORT_LABELS) as SortOption[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSortChange(s)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                      sort === s
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {SORT_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Lista de reseñas */}
          <div className="space-y-3">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} onFlag={handleFlag} />
            ))}
          </div>

          {/* Load more */}
          {hasMore && (
            <button
              onClick={handleLoadMore}
              disabled={loadingMore}
              className="w-full border border-gray-300 text-gray-700 rounded-lg py-2.5 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
            >
              {loadingMore ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
              {loadingMore ? 'Cargando…' : `Ver más reseñas (${total - reviews.length} restantes)`}
            </button>
          )}
        </>
      )}
    </section>
  )
}
