'use client';

import { useEffect, useState } from 'react';
import { PricePreviewResult } from '@/types/pricing';

interface Props {
  canchaId: string;
  fecha: string;
  hora: string;
  duracion?: number;
  precioBase?: number;
}

/**
 * Muestra el precio de un slot con badges de hora pico / precio especial.
 * Usado en el checkout del jugador para que no haya sorpresas.
 */
export default function SlotPriceBadge({ canchaId, fecha, hora, duracion = 90, precioBase }: Props) {
  const [preview, setPreview] = useState<PricePreviewResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/canchas/${canchaId}/price-preview?fecha=${fecha}&hora=${hora}&duracion=${duracion}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { setPreview(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, [canchaId, fecha, hora, duracion]);

  if (loading) {
    return <span className="text-sm text-gray-400 animate-pulse">Calculando precio...</span>;
  }

  if (!preview) {
    return precioBase ? (
      <span className="text-lg font-bold text-gray-900">${precioBase.toLocaleString('es-AR')}</span>
    ) : null;
  }

  const esPico = preview.precio_final > (precioBase ?? preview.precio_base) * 1.1;
  const esEspecial = preview.precio_final < (precioBase ?? preview.precio_base) * 0.95;

  return (
    <div className="flex flex-col gap-1">
      {/* Precio principal */}
      <div className="flex items-center gap-2">
        <span className="text-2xl font-bold text-gray-900">
          ${preview.precio_final.toLocaleString('es-AR')}
        </span>
        <span className="text-sm text-gray-500">ARS</span>
      </div>

      {/* Badge hora pico */}
      {esPico && (
        <span className="inline-flex items-center gap-1 text-xs font-medium bg-red-100 text-red-700 px-2.5 py-1 rounded-full w-fit">
          🔥 Hora pico
        </span>
      )}

      {/* Badge precio especial */}
      {esEspecial && (
        <span className="inline-flex items-center gap-1 text-xs font-medium bg-green-100 text-green-700 px-2.5 py-1 rounded-full w-fit">
          💚 Precio especial
        </span>
      )}

      {/* Desglose (tooltip-like) */}
      {preview.reglas_aplicadas.length > 0 && (preview.precio_final !== preview.precio_base) && (
        <details className="mt-1">
          <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600 select-none">
            Ver desglose
          </summary>
          <div className="mt-1.5 bg-gray-50 rounded-lg p-2.5 text-xs text-gray-600 space-y-1">
            <div className="flex justify-between">
              <span>Precio base</span>
              <span>${preview.precio_base.toLocaleString('es-AR')}</span>
            </div>
            {preview.reglas_aplicadas.slice(0, 3).map((r, i) => (
              <div key={i} className="flex justify-between text-blue-600">
                <span>{r.nombre}</span>
                <span>${r.precio_ars.toLocaleString('es-AR')}</span>
              </div>
            ))}
            <div className="flex justify-between font-semibold border-t border-gray-200 pt-1 mt-1">
              <span>Total</span>
              <span>${preview.precio_final.toLocaleString('es-AR')}</span>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
