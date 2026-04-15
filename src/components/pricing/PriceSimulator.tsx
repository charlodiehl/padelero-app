'use client';

import { useState } from 'react';
import { Calculator } from 'lucide-react';
import { PricePreviewResponse } from '@/types/pricing';

interface Props {
  canchaId: string;
  canchaName: string;
}

export default function PriceSimulator({ canchaId, canchaName }: Props) {
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PricePreviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function simulate() {
    if (!fecha || !hora) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(
        `/api/canchas/${canchaId}/price-preview?fecha=${fecha}&hora=${hora}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al calcular');
      setResult(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-gray-50 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <Calculator className="w-4 h-4 text-gray-500" />
        <h4 className="text-sm font-medium text-gray-700">
          Simulador de precio — {canchaName}
        </h4>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs text-gray-500 mb-1">Fecha</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            min={new Date().toISOString().slice(0, 10)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Horario</label>
          <input
            type="time"
            value={hora}
            onChange={(e) => setHora(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <button
          onClick={simulate}
          disabled={!fecha || !hora || loading}
          className="px-4 py-1.5 bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {loading ? 'Calculando…' : 'Calcular'}
        </button>
      </div>

      {error && (
        <p className="mt-2 text-sm text-red-500">{error}</p>
      )}

      {result && (
        <div className="mt-3 flex items-center gap-4">
          <div>
            <p className="text-2xl font-bold text-gray-900">
              ${result.precio.toLocaleString('es-AR')}
            </p>
            {result.precio !== result.precio_base && (
              <p className="text-xs text-gray-400 line-through">
                Base: ${result.precio_base.toLocaleString('es-AR')}
              </p>
            )}
          </div>
          {result.badge && (
            <span
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                result.badge === 'Hora pico'
                  ? 'bg-red-100 text-red-700'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              {result.badge}
            </span>
          )}
          {result.tooltip && (
            <p className="text-xs text-gray-500 italic">{result.tooltip}</p>
          )}
        </div>
      )}
    </div>
  );
}
