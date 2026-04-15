'use client';

import { BadgeWithProgress, RAREZA_COLORS, RAREZA_LABEL } from '@/types/badge';
import { Share2, Lock } from 'lucide-react';

interface BadgeCardProps {
  data: BadgeWithProgress;
  playerId?: string;
  onShare?: (slug: string) => void;
}

export function BadgeCard({ data, playerId, onShare }: BadgeCardProps) {
  const { badge, earned, earned_at, progress, total } = data;
  const colorClass = RAREZA_COLORS[badge.rareza];
  const progressPct = progress != null && total != null
    ? Math.min(100, Math.round((progress / total) * 100))
    : 0;

  return (
    <div
      className={`relative rounded-2xl border-2 p-4 flex flex-col items-center gap-2 transition-all duration-200
        ${earned ? `${colorClass} shadow-lg` : 'bg-gray-50 border-gray-200 opacity-60 grayscale'}
      `}
    >
      {/* Rareza label */}
      {earned && (
        <span className={`absolute top-2 right-2 text-xs font-bold px-2 py-0.5 rounded-full ${colorClass}`}>
          {RAREZA_LABEL[badge.rareza]}
        </span>
      )}

      {/* Emoji */}
      <div className="text-5xl mt-1">
        {earned ? badge.icono_emoji : <Lock className="w-10 h-10 text-gray-400" />}
      </div>

      {/* Nombre */}
      <h3 className="font-bold text-sm text-center leading-tight">{badge.nombre}</h3>

      {/* Descripcion */}
      <p className="text-xs text-gray-500 text-center leading-snug">{badge.descripcion}</p>

      {/* Progreso (solo si no está ganado y hay datos) */}
      {!earned && progress != null && total != null && (
        <div className="w-full mt-1">
          <div className="flex justify-between text-xs text-gray-400 mb-1">
            <span>{progress}/{total}</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-400 rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Fecha de logro */}
      {earned && earned_at && (
        <p className="text-xs text-gray-400">
          {new Date(earned_at).toLocaleDateString('es-AR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </p>
      )}

      {/* Botón compartir */}
      {earned && playerId && onShare && (
        <button
          onClick={() => onShare(badge.slug)}
          className="mt-1 flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
        >
          <Share2 className="w-3 h-3" />
          Compartir
        </button>
      )}
    </div>
  );
}
