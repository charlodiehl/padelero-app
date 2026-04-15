'use client'

import { PartyPostWithPlayers } from '@/types/party'
import { MapPin, Clock, Users, Zap } from 'lucide-react'

interface PartyCardProps {
  post: PartyPostWithPlayers
  currentUserId?: string
  onJoin?: (postId: string) => void
  onLeave?: (postId: string) => void
  joinLoading?: boolean
}

export default function PartyCard({
  post,
  currentUserId,
  onJoin,
  onLeave,
  joinLoading,
}: PartyCardProps) {
  const esMio = currentUserId === post.creador_id
  const yaEstoy = currentUserId && post.jugadores_actuales.includes(currentUserId)
  const estaCompleto = post.estado === 'full'
  const jugadoresQueFaltan = post.jugadores_necesarios - (post.jugadores_actuales.length - 1)

  const fechaFormateada = new Date(post.fecha + 'T12:00:00').toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {post.creador_avatar ? (
            <img
              src={post.creador_avatar}
              alt={post.creador_nombre || 'Jugador'}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-sm">
              {(post.creador_nombre || 'J')[0].toUpperCase()}
            </div>
          )}
          <div>
            <p className="font-semibold text-gray-900 text-sm">{post.creador_nombre || 'Jugador'}</p>
            <p className="text-xs text-gray-500">{fechaFormateada}</p>
          </div>
        </div>

        {/* Badge estado */}
        {estaCompleto ? (
          <span className="bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full">
            ¡Completo!
          </span>
        ) : (
          <span className="bg-primary-100 text-primary-700 text-xs font-semibold px-2.5 py-1 rounded-full">
            {jugadoresQueFaltan} {jugadoresQueFaltan === 1 ? 'lugar' : 'lugares'}
          </span>
        )}
      </div>

      {/* Info */}
      <div className="space-y-1.5 mb-3">
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          <span>{post.zona || post.ciudad}</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm text-gray-600">
          <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
          <span>{post.hora_inicio.slice(0, 5)} – {post.hora_fin.slice(0, 5)}</span>
        </div>
        {(post.nivel_elo_min || post.nivel_elo_max) && (
          <div className="flex items-center gap-1.5 text-sm text-gray-600">
            <Zap className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span>
              Nivel ELO:&nbsp;
              {post.nivel_elo_min && post.nivel_elo_max
                ? `${post.nivel_elo_min} – ${post.nivel_elo_max}`
                : post.nivel_elo_min
                ? `desde ${post.nivel_elo_min}`
                : `hasta ${post.nivel_elo_max}`}
            </span>
          </div>
        )}
      </div>

      {/* Mensaje */}
      {post.mensaje && (
        <p className="text-sm text-gray-700 bg-gray-50 rounded-lg px-3 py-2 mb-3 italic">
          "{post.mensaje}"
        </p>
      )}

      {/* Jugadores unidos */}
      {post.jugadores_unidos && post.jugadores_unidos.length > 0 && (
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-3.5 h-3.5 text-gray-400" />
          <div className="flex -space-x-2">
            {post.jugadores_unidos.slice(0, 5).map((j) => (
              j.avatar ? (
                <img
                  key={j.jugador_id}
                  src={j.avatar}
                  alt={j.nombre || 'Jugador'}
                  title={j.nombre || 'Jugador'}
                  className="w-6 h-6 rounded-full border-2 border-white object-cover"
                />
              ) : (
                <div
                  key={j.jugador_id}
                  title={j.nombre || 'Jugador'}
                  className="w-6 h-6 rounded-full border-2 border-white bg-primary-200 flex items-center justify-center text-xs text-primary-700 font-bold"
                >
                  {(j.nombre || 'J')[0].toUpperCase()}
                </div>
              )
            ))}
          </div>
          <span className="text-xs text-gray-500">
            {post.jugadores_aceptados_count} sumado{post.jugadores_aceptados_count !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Botón acción */}
      {!esMio && currentUserId && (
        <button
          onClick={() => yaEstoy ? onLeave?.(post.id) : onJoin?.(post.id)}
          disabled={joinLoading || (estaCompleto && !yaEstoy)}
          className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors ${
            yaEstoy
              ? 'bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600'
              : estaCompleto
              ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
              : 'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800'
          } disabled:opacity-60`}
        >
          {joinLoading
            ? 'Procesando...'
            : yaEstoy
            ? 'Abandonar partido'
            : estaCompleto
            ? 'Partido completo'
            : post.aprobacion_manual
            ? 'Solicitar unirme'
            : 'Sumarme'}
        </button>
      )}
    </div>
  )
}
