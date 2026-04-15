'use client';

import { OpenMatch } from '@/types/open-match';
import { Calendar, Clock, MapPin, Users, Swords, Heart, Lock } from 'lucide-react';

interface OpenMatchCardProps {
  match: OpenMatch;
  onJoin: (match: OpenMatch) => void;
}

function EloRangeTag({ min, max }: { min: number; max: number }) {
  const color =
    min >= 1600
      ? 'bg-red-100 text-red-700'
      : min >= 1400
      ? 'bg-orange-100 text-orange-700'
      : min >= 1200
      ? 'bg-yellow-100 text-yellow-700'
      : 'bg-green-100 text-green-700';

  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>
      ELO {min}–{max}
    </span>
  );
}

function PlayerSlots({ confirmed, total }: { confirmed: number; total: number }) {
  return (
    <div className="flex gap-1 items-center">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold ${
            i < confirmed
              ? 'bg-primary-600 border-primary-600 text-white'
              : 'bg-gray-100 border-gray-300 text-gray-400'
          }`}
        >
          {i < confirmed ? '✓' : '+'}
        </div>
      ))}
      <span className="ml-1 text-sm text-gray-600">
        {confirmed}/{total}
      </span>
    </div>
  );
}

export function OpenMatchCard({ match, onJoin }: OpenMatchCardProps) {
  const disponibles = match.lugares_totales - match.jugadores_confirmados;
  const esCancelado = match.estado === 'cancelado';
  const esCompleto = match.estado === 'completo';
  const puedeUnirse = !esCancelado && !esCompleto;

  const fechaFormateada = new Date(match.fecha + 'T12:00:00').toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const eloPromedio =
    match.jugadores.length > 0
      ? Math.round(
          match.jugadores
            .filter((j) => j.estado === 'confirmado')
            .reduce((sum, j) => sum + j.elo, 0) /
            Math.max(1, match.jugadores.filter((j) => j.estado === 'confirmado').length)
        )
      : match.organizador_elo;

  return (
    <div
      className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-all hover:shadow-md ${
        esCancelado ? 'opacity-60' : ''
      }`}
    >
      {/* Header strip */}
      <div
        className={`h-1.5 w-full ${
          esCompleto
            ? 'bg-gray-400'
            : esCancelado
            ? 'bg-red-400'
            : match.modalidad === 'competitivo'
            ? 'bg-orange-500'
            : 'bg-primary-600'
        }`}
      />

      <div className="p-4">
        {/* Top row: modalidad + estado */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {match.modalidad === 'competitivo' ? (
              <span className="flex items-center gap-1 text-xs font-semibold text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full">
                <Swords className="w-3 h-3" /> Competitivo
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs font-semibold text-primary-700 bg-primary-50 px-2 py-0.5 rounded-full">
                <Heart className="w-3 h-3" /> Amistoso
              </span>
            )}
            {match.moderacion_activa && (
              <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                <Lock className="w-3 h-3" /> Moderado
              </span>
            )}
          </div>
          {esCompleto && (
            <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
              Completo
            </span>
          )}
          {esCancelado && (
            <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
              Cancelado
            </span>
          )}
        </div>

        {/* Club & cancha */}
        <h3 className="font-bold text-gray-900 text-base leading-tight">{match.club_nombre}</h3>
        <p className="text-sm text-gray-500 mb-3">{match.cancha_nombre}</p>

        {/* Date, time, location */}
        <div className="space-y-1.5 mb-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <span className="capitalize">{fechaFormateada}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <span>
              {match.hora_inicio} – {match.hora_fin}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <span className="truncate">{match.club_ciudad}</span>
          </div>
        </div>

        {/* ELO range */}
        <div className="mb-3">
          <EloRangeTag min={match.nivel_elo_min} max={match.nivel_elo_max} />
          {match.jugadores_confirmados > 0 && (
            <span className="text-xs text-gray-400 ml-2">ELO promedio: {eloPromedio}</span>
          )}
        </div>

        {/* Players */}
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-gray-400" />
          <PlayerSlots confirmed={match.jugadores_confirmados} total={match.lugares_totales} />
        </div>

        {/* Footer: price + action */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div>
            <span className="text-lg font-bold text-gray-900">
              ${match.precio_por_jugador_ars.toLocaleString('es-AR')}
            </span>
            <span className="text-xs text-gray-400 ml-1">/ jugador</span>
          </div>
          {puedeUnirse ? (
            <button
              onClick={() => onJoin(match)}
              className="px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 transition-colors"
            >
              {disponibles === 1 ? '¡Último lugar!' : `Unirme (${disponibles} libres)`}
            </button>
          ) : (
            <button
              disabled
              className="px-4 py-2 bg-gray-100 text-gray-400 text-sm font-semibold rounded-lg cursor-not-allowed"
            >
              {esCompleto ? 'Completo' : 'Cancelado'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
