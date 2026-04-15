'use client';

import { Flame, Tag, Info } from 'lucide-react';

interface Props {
  badge: string | null;
  tooltip?: string | null;
  precio: number;
  precioBase?: number;
  size?: 'sm' | 'md';
}

/**
 * Badge de precio dinámico para mostrar en el checkout del jugador.
 * - "Hora pico" → rojo con llama
 * - "Precio especial" → azul con tag
 * - Sin badge → solo muestra el precio
 */
export default function PriceBadge({
  badge,
  tooltip,
  precio,
  precioBase,
  size = 'md',
}: Props) {
  const isLg = size === 'md';

  const badgeEl = badge ? (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${
        isLg ? 'text-xs' : 'text-xs'
      } ${
        badge === 'Hora pico'
          ? 'bg-red-100 text-red-600'
          : 'bg-blue-100 text-blue-600'
      }`}
      title={tooltip ?? undefined}
    >
      {badge === 'Hora pico' ? (
        <Flame className="w-3 h-3" />
      ) : (
        <Tag className="w-3 h-3" />
      )}
      {badge}
    </span>
  ) : null;

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-center gap-2">
        <span className={`font-bold text-gray-900 ${isLg ? 'text-xl' : 'text-base'}`}>
          ${precio.toLocaleString('es-AR')}
        </span>
        {badgeEl}
        {tooltip && (
          <span title={tooltip} className="cursor-help">
            <Info className="w-3.5 h-3.5 text-gray-400" />
          </span>
        )}
      </div>
      {precioBase && precioBase !== precio && (
        <span className={`text-gray-400 line-through ${isLg ? 'text-sm' : 'text-xs'}`}>
          Precio base: ${precioBase.toLocaleString('es-AR')}
        </span>
      )}
    </div>
  );
}
