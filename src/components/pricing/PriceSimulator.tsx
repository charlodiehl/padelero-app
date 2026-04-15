'use client';

import { useState } from 'react';
import { PricePreviewResult } from '@/types/pricing';

interface Props {
  canchaId: string;
}

export default function PriceSimulator({ canchaId }: Props) {
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [hora, setHora] = useState('19:00');
  const [duracion, setDuracion] = useState('90');
  const [result, setResult] = useState<PricePreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function simular() {
    setLoading(true);
    setError('');
    setResult(null);
    const url = `/api/canchas/${canchaId}/price-preview?fecha=${fecha}&hora=${hora}&duracion=${duracion}`;
    const res = await fetch(url);
    setLoading(false);
    if (!res.ok) {
      const d = await res.json();
      setError(d.error ?? 'Error al calcular precio.');
      return;
    }
    setResult(await res.json());
  }

  return (
    <div className="bg-gray-50 rounded-2xl p-5">
      <h3 className="font-semibold text-gray-800 mb-4">
        🔮 Simulador de precios
      </h3>
      <p className="text-sm text-gray-500 mb-4">
        ¿Cuánto pagaría un jugador en una fecha y hora específica?
      </p>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Fecha</label>
          <input
            type="date"
            value={fecha}
            onChange={e => setFecha(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Hora</label>
          <input
            type="time"
            value={hora}
            onChange={e => setHora(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Duración (min)</label>
          <select
            value={duracion}
            onChange={e => setDuracion(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="60">60 min</option>
            <option value="90">90 min</option>
            <option value="120">120 min</option>
          </select>
        </div>
      </div>

      <button
        onClick={simular}
        disabled={loading}
        className="w-full py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
      >
        {loading ? 'Calculando...' : 'Calcular precio'}
      </button>

      {error && (
        <p className="mt-3 text-sm text-red-600">{error}</p>
      )}

      {result && (
        <div className="mt-4 bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-600">
              {result.fecha} a las {result.hora_inicio}
            </span>
            <span className="text-2xl font-bold text-gray-900">
              ${result.precio_final.toLocaleString('es-AR')}
            </span>
          </div>
          {result.precio_base !== result.precio_final && (
            <p className="text-xs text-gray-500 mb-2">
              Precio base: ${result.precio_base.toLocaleString('es-AR')} ARS
            </p>
          )}
          {result.reglas_aplicadas.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Reglas activas:</p>
              {result.reglas_aplicadas.map((r, i) => (
                <div key={i} className="flex justify-between text-xs text-gray-600 py-0.5">
                  <span>{r.nombre}</span>
                  <span className="text-gray-400">prioridad {r.prioridad}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
