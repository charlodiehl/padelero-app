import { useState, useEffect } from 'react';
import { PricePreviewResponse } from '@/types/pricing';

/**
 * Hook para calcular el precio dinámico de un slot.
 * Se usa en el checkout del jugador para mostrar el precio final con badges.
 *
 * Integra con F7 (Reservas), F11 (MercadoPago) y F6 (Panel de Caja).
 */
export function useDynamicPrice(
  canchaId: string | null,
  fecha: string | null,  // YYYY-MM-DD
  hora: string | null,   // HH:MM
) {
  const [data, setData] = useState<PricePreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canchaId || !fecha || !hora) {
      setData(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/canchas/${canchaId}/price-preview?fecha=${fecha}&hora=${hora}`)
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) {
          if (json.error) {
            setError(json.error);
          } else {
            setData(json as PricePreviewResponse);
          }
        }
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [canchaId, fecha, hora]);

  return { data, loading, error };
}
