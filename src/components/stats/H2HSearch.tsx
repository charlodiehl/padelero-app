'use client';

/**
 * H2HSearch — Busca un rival y muestra el head-to-head.
 * Feature: PAD-212
 */

import { useState } from 'react';
import { Search } from 'lucide-react';
import type { H2HResponse } from '@/app/api/players/[id]/stats/h2h/[rivalId]/route';

interface Props {
  playerId: string;
}

export function H2HSearch({ playerId }: Props) {
  const [query, setQuery] = useState('');
  const [rivalId, setRivalId] = useState('');
  const [h2h, setH2h] = useState<H2HResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Buscar usuario por username -> obtener su ID
  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setH2h(null);

    try {
      const res = await fetch(`/api/jugadores/${encodeURIComponent(query.trim())}`);
      if (!res.ok) {
        setError('Jugador no encontrado. Ingresá el username exacto.');
        return;
      }
      const profile = await res.json();
      const foundId: string = profile.userId;
      setRivalId(foundId);

      // Buscar H2H
      const h2hRes = await fetch(`/api/players/${playerId}/stats/h2h/${foundId}`);
      if (!h2hRes.ok) {
        setError('Error al obtener head-to-head.');
        return;
      }
      const data: H2HResponse = await h2hRes.json();
      setH2h(data);
    } catch {
      setError('Error de conexión. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Username del rival (ej: juan.perez)"
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-xl hover:bg-emerald-600 disabled:opacity-50 transition-colors"
        >
          {loading ? '...' : 'Buscar'}
        </button>
      </form>

      {error && (
        <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-xl">{error}</p>
      )}

      {h2h && (
        <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
          {h2h.totalGames === 0 ? (
            <p className="text-sm text-gray-500 text-center">Nunca jugaron entre sí.</p>
          ) : (
            <>
              <div className="flex items-center justify-between text-sm font-medium text-gray-700">
                <span>{h2h.totalGames} partidos en total</span>
                <span className="text-xs text-gray-400">
                  Último: {h2h.lastMatchAt
                    ? new Date(h2h.lastMatchAt).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' })
                    : '—'}
                </span>
              </div>

              {/* Barra H2H */}
              <div className="w-full h-6 rounded-full overflow-hidden bg-red-200 relative">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${h2h.playerWinrate}%` }}
                />
                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-bold text-white">
                  {h2h.playerWins}V
                </span>
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-bold text-red-800">
                  {h2h.rivalWins}D
                </span>
              </div>

              <p className="text-center text-sm text-gray-600">
                {h2h.playerWinrate >= 60
                  ? `Dominás esta rivalidad (${h2h.playerWinrate}% de victorias)`
                  : h2h.playerWinrate >= 40
                  ? `Rivalidad pareja (${h2h.playerWinrate}% de victorias)`
                  : `Este rival te tiene complicado (${h2h.playerWinrate}% de victorias)`}
              </p>

              {/* Últimos partidos */}
              {h2h.recentMatches.length > 0 && (
                <div className="flex gap-1.5 flex-wrap">
                  <span className="text-xs text-gray-400 w-full">Últimos partidos:</span>
                  {h2h.recentMatches.slice(0, 8).map((m) => (
                    <span
                      key={m.id}
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        m.result === 'win'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-red-100 text-red-600'
                      }`}
                    >
                      {m.result === 'win' ? 'V' : 'D'}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
