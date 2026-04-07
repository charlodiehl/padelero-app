'use client';

/**
 * EloLeaderboard — Tabla sorteable de ranking ELO por club
 * Feature: PAD-35
 */

import { useEffect, useState, useCallback } from 'react';
import { Trophy, ChevronUp, ChevronDown, ChevronsUpDown, RefreshCw } from 'lucide-react';

export interface LeaderboardEntry {
  position: number;
  userId: string;
  email: string | null;
  eloRating: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  winrate: number;
  category: string;
  updatedAt: string;
}

type SortField = 'position' | 'eloRating' | 'gamesPlayed' | 'winrate';
type SortDir = 'asc' | 'desc';

const CATEGORIES = ['all', '1ra', '2da', '3ra', 'libre'] as const;

interface Props {
  clubId: string;
}

export function EloLeaderboard({ clubId }: Props) {
  const [data, setData] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('position');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (category !== 'all') params.set('category', category);

      const res = await fetch(`/api/clubs/${clubId}/leaderboard?${params}`);
      if (!res.ok) throw new Error('Error al cargar el leaderboard');
      const json = await res.json();
      setData(json.leaderboard ?? []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [clubId, category]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'position' ? 'asc' : 'desc');
    }
  }

  const sorted = [...data].sort((a, b) => {
    const mul = sortDir === 'asc' ? 1 : -1;
    return (a[sortField] - b[sortField]) * mul;
  });

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <ChevronsUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === 'asc'
      ? <ChevronUp className="w-3 h-3" />
      : <ChevronDown className="w-3 h-3" />;
  }

  function medalColor(pos: number) {
    if (pos === 1) return 'text-yellow-500';
    if (pos === 2) return 'text-gray-400';
    if (pos === 3) return 'text-amber-600';
    return 'text-gray-500';
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-500" />
          <h2 className="font-semibold text-gray-800 text-lg">Ranking ELO</h2>
        </div>
        <button
          onClick={fetchLeaderboard}
          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          title="Actualizar"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filtro categoría */}
      <div className="flex gap-2 px-6 py-3 border-b border-gray-50 overflow-x-auto">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-emerald-500 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {cat === 'all' ? 'Todas' : cat}
          </button>
        ))}
      </div>

      {/* Tabla */}
      {error ? (
        <div className="px-6 py-8 text-center text-red-500 text-sm">{error}</div>
      ) : loading ? (
        <div className="px-6 py-8 text-center text-gray-400 text-sm">Cargando ranking...</div>
      ) : sorted.length === 0 ? (
        <div className="px-6 py-8 text-center text-gray-400 text-sm">
          No hay jugadores en esta categoría todavía.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                <th
                  className="px-4 py-3 text-left cursor-pointer select-none hover:text-gray-700"
                  onClick={() => handleSort('position')}
                >
                  <span className="flex items-center gap-1">
                    # <SortIcon field="position" />
                  </span>
                </th>
                <th className="px-4 py-3 text-left">Jugador</th>
                <th
                  className="px-4 py-3 text-right cursor-pointer select-none hover:text-gray-700"
                  onClick={() => handleSort('eloRating')}
                >
                  <span className="flex items-center justify-end gap-1">
                    ELO <SortIcon field="eloRating" />
                  </span>
                </th>
                <th
                  className="px-4 py-3 text-right cursor-pointer select-none hover:text-gray-700"
                  onClick={() => handleSort('gamesPlayed')}
                >
                  <span className="flex items-center justify-end gap-1">
                    Partidos <SortIcon field="gamesPlayed" />
                  </span>
                </th>
                <th
                  className="px-4 py-3 text-right cursor-pointer select-none hover:text-gray-700"
                  onClick={() => handleSort('winrate')}
                >
                  <span className="flex items-center justify-end gap-1">
                    Win% <SortIcon field="winrate" />
                  </span>
                </th>
                <th className="px-4 py-3 text-center">Cat.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sorted.map((player) => (
                <tr
                  key={player.userId}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-3">
                    <span className={`font-bold ${medalColor(player.position)}`}>
                      {player.position <= 3 ? ['🥇', '🥈', '🥉'][player.position - 1] : player.position}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800">
                    {player.email?.split('@')[0] ?? player.userId.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-bold text-emerald-600">{player.eloRating}</span>
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600">
                    <span title={`${player.wins}W / ${player.losses}L`}>
                      {player.gamesPlayed}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`font-medium ${
                        player.winrate >= 60
                          ? 'text-emerald-600'
                          : player.winrate >= 40
                          ? 'text-gray-600'
                          : 'text-red-500'
                      }`}
                    >
                      {player.winrate}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs">
                      {player.category}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
