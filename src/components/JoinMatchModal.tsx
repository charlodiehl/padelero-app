'use client';

import { OpenMatch } from '@/types/open-match';
import { X, Calendar, Clock, MapPin, Users, CreditCard, ShieldCheck } from 'lucide-react';

interface JoinMatchModalProps {
  match: OpenMatch;
  onClose: () => void;
  onConfirm: (match: OpenMatch) => void;
}

export function JoinMatchModal({ match, onClose, onConfirm }: JoinMatchModalProps) {
  const fechaFormateada = new Date(match.fecha + 'T12:00:00').toLocaleDateString('es-AR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const jugadoresConfirmados = match.jugadores.filter((j) => j.estado === 'confirmado');

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Unirme al partido</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Club & match info */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <h3 className="font-semibold text-gray-900">{match.club_nombre}</h3>
            <p className="text-sm text-gray-500">{match.cancha_nombre}</p>
            <div className="flex flex-col gap-1.5 mt-2">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="capitalize">{fechaFormateada}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="w-4 h-4 text-gray-400" />
                <span>
                  {match.hora_inicio} – {match.hora_fin}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4 text-gray-400" />
                <span>{match.club_direccion}, {match.club_ciudad}</span>
              </div>
            </div>
          </div>

          {/* Players already confirmed */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-semibold text-gray-700">
                Jugadores confirmados ({jugadoresConfirmados.length}/{match.lugares_totales})
              </span>
            </div>
            <div className="space-y-2">
              {jugadoresConfirmados.map((j) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm">
                      {j.nombre.charAt(0)}
                    </div>
                    <span className="text-sm font-medium text-gray-800">{j.nombre}</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-500">ELO {j.elo}</span>
                </div>
              ))}
              {/* Empty slots */}
              {Array.from({
                length: match.lugares_totales - jugadoresConfirmados.length,
              }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2 border-2 border-dashed border-gray-200"
                >
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-400 text-lg">
                    +
                  </div>
                  <span className="text-sm text-gray-400">Lugar disponible</span>
                </div>
              ))}
            </div>
          </div>

          {/* Moderation notice */}
          {match.moderacion_activa && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <ShieldCheck className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-amber-700">
                El organizador revisa las solicitudes antes de confirmarlas. Tu pago se procesará
                solo si sos aprobado.
              </p>
            </div>
          )}

          {/* Price */}
          <div className="bg-primary-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600">Tu parte del partido</span>
              <span className="text-xl font-bold text-primary-700">
                ${match.precio_por_jugador_ars.toLocaleString('es-AR')}
              </span>
            </div>
            <p className="text-xs text-gray-400">
              El costo total se divide entre los {match.lugares_totales} jugadores
            </p>
          </div>

          {/* Action */}
          <button
            onClick={() => onConfirm(match)}
            className="w-full py-3.5 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
          >
            <CreditCard className="w-5 h-5" />
            {match.moderacion_activa ? 'Solicitar unirme' : 'Unirme y Pagar'}
          </button>

          <p className="text-xs text-center text-gray-400">
            El pago se procesa con MercadoPago de forma segura
          </p>
        </div>
      </div>
    </div>
  );
}
