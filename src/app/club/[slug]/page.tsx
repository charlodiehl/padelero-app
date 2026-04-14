import { notFound } from 'next/navigation'
import { MapPin, Phone, Globe, Instagram, MessageCircle, Star } from 'lucide-react'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { ClubReviewsSection } from '@/components/reviews/ClubReviewsSection'

interface Props {
  params: { slug: string }
}

async function getClub(slug: string) {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from('clubes')
    .select(
      `id, nombre, slug, direccion, lat, lng, telefono, email,
       logo_url, fotos, amenities, horario_apertura, horario_cierre,
       precio_base, activo, rating_promedio, total_reviews`
    )
    .eq('slug', slug)
    .eq('activo', true)
    .single()

  if (error || !data) return null
  return data
}

export default async function ClubProfilePage({ params }: Props) {
  const club = await getClub(params.slug)
  if (!club) notFound()

  const fotos: string[] = Array.isArray(club.fotos) ? club.fotos : []

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
          <a href="/buscar" className="text-gray-400 hover:text-gray-700 text-sm">← Volver</a>
          <span className="text-gray-300">|</span>
          <span className="font-semibold text-gray-900 truncate">{club.nombre}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Hero */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {fotos.length > 0 && (
            <img
              src={fotos[0]}
              alt={club.nombre}
              className="w-full h-48 object-cover"
            />
          )}
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{club.nombre}</h1>
                {club.direccion && (
                  <div className="flex items-center gap-1.5 text-gray-600 text-sm mt-1.5">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>{club.direccion}</span>
                  </div>
                )}
              </div>

              {/* Rating badge */}
              {club.total_reviews > 0 && (
                <div className="text-center shrink-0">
                  <div className="flex items-center gap-1 bg-yellow-50 border border-yellow-200 px-3 py-1.5 rounded-xl">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-bold text-gray-900">
                      {Number(club.rating_promedio).toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{club.total_reviews} reseñas</p>
                </div>
              )}
            </div>

            {/* Info rápida */}
            <div className="flex flex-wrap gap-3 mt-4 text-sm text-gray-600">
              {club.horario_apertura && club.horario_cierre && (
                <span className="bg-gray-100 px-3 py-1 rounded-full">
                  {club.horario_apertura} – {club.horario_cierre}
                </span>
              )}
              {club.precio_base && (
                <span className="bg-gray-100 px-3 py-1 rounded-full">
                  Desde ${club.precio_base}/hora
                </span>
              )}
            </div>

            {/* Contact */}
            <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
              {club.telefono && (
                <a
                  href={`tel:${club.telefono}`}
                  className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-primary-600 bg-gray-100 hover:bg-primary-50 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Phone className="w-4 h-4" />
                  Llamar
                </a>
              )}
              {club.email && club.email.includes('instagram') && (
                <a
                  href={`https://instagram.com/${club.email.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-pink-600 bg-gray-100 hover:bg-pink-50 px-3 py-1.5 rounded-lg transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                  Instagram
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Sección Reseñas */}
        <ClubReviewsSection
          clubId={club.id}
          clubName={club.nombre}
          // reservaIdParaReseñar se pasa desde el cliente cuando el usuario está logueado
        />
      </main>
    </div>
  )
}

export async function generateMetadata({ params }: Props) {
  const club = await getClub(params.slug)
  if (!club) return { title: 'Club no encontrado' }
  return {
    title: `${club.nombre} | Padelero`,
    description: `Reservá en ${club.nombre}. ${club.total_reviews > 0 ? `Calificación: ${Number(club.rating_promedio).toFixed(1)}/5 basada en ${club.total_reviews} reseñas.` : ''}`,
  }
}
