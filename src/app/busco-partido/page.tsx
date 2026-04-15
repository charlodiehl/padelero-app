'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Calendar, MapPin } from 'lucide-react'
import PartyCard from '@/components/PartyCard'
import CreatePartyModal from '@/components/CreatePartyModal'
import { PartyPostWithPlayers } from '@/types/party'

const CIUDADES = ['Buenos Aires', 'Córdoba', 'Rosario', 'Mendoza', 'La Plata', 'Mar del Plata']

export default function BuscoPartidoPage() {
  const [posts, setPosts] = useState<PartyPostWithPlayers[]>([])
  const [loading, setLoading] = useState(true)
  const [joinLoadingId, setJoinLoadingId] = useState<string | null>(null)
  const [showModal, setShowModal] = useState(false)

  // Filtros
  const [ciudad, setCiudad] = useState('')
  const [fecha, setFecha] = useState('')

  // En un proyecto real vendría de la sesión (NextAuth/Supabase Auth)
  // Por ahora lo dejamos como null para mostrar el feed público
  const currentUserId: string | undefined = undefined
  const sessionToken: string = ''

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (ciudad) params.set('ciudad', ciudad)
      if (fecha) params.set('fecha', fecha)

      const res = await fetch(`/api/party-posts?${params.toString()}`)
      const json = await res.json()
      setPosts(json.data || [])
    } catch {
      setPosts([])
    } finally {
      setLoading(false)
    }
  }, [ciudad, fecha])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  async function handleJoin(postId: string) {
    if (!sessionToken) return
    setJoinLoadingId(postId)
    try {
      await fetch(`/api/party-posts/${postId}/join`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      })
      await fetchPosts()
    } finally {
      setJoinLoadingId(null)
    }
  }

  async function handleLeave(postId: string) {
    if (!sessionToken) return
    setJoinLoadingId(postId)
    try {
      await fetch(`/api/party-posts/${postId}/leave`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      })
      await fetchPosts()
    } finally {
      setJoinLoadingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-20">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Busco Partido</h1>
              <p className="text-xs text-gray-500">Encontrá jugadores para completar tu partido</p>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 bg-primary-600 text-white px-3 py-2 rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Publicar</span>
            </button>
          </div>

          {/* Filtros */}
          <div className="flex gap-2">
            <div className="flex-1 flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
              <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
              <select
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
                className="flex-1 bg-transparent text-sm text-gray-700 focus:outline-none"
              >
                <option value="">Todas las ciudades</option>
                {CIUDADES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
              <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="bg-transparent text-sm text-gray-700 focus:outline-none w-32"
              />
            </div>
            {(ciudad || fecha) && (
              <button
                onClick={() => { setCiudad(''); setFecha('') }}
                className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 bg-gray-50 border border-gray-200 rounded-lg"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feed */}
      <div className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-gray-100 p-4 animate-pulse">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 rounded-full bg-gray-200" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 bg-gray-200 rounded w-24" />
                    <div className="h-2.5 bg-gray-100 rounded w-16" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-full" />
                  <div className="h-3 bg-gray-100 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7 text-primary-400" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">No hay partidos disponibles</h3>
            <p className="text-sm text-gray-500 mb-6">
              {ciudad || fecha
                ? 'No encontramos partidos con esos filtros. Probá cambiarlos.'
                : 'Sé el primero en publicar una búsqueda de partido.'}
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="bg-primary-600 text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors"
            >
              Publicar búsqueda
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PartyCard
                key={post.id}
                post={post}
                currentUserId={currentUserId}
                onJoin={handleJoin}
                onLeave={handleLeave}
                joinLoading={joinLoadingId === post.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* FAB mobile */}
      <button
        onClick={() => setShowModal(true)}
        className="fixed bottom-6 right-6 sm:hidden w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-primary-700 transition-colors z-30"
        aria-label="Publicar búsqueda de partido"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Modal crear publicación */}
      {showModal && (
        <CreatePartyModal
          token={sessionToken}
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false)
            fetchPosts()
          }}
        />
      )}
    </div>
  )
}
