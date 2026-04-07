'use client';

/**
 * /dashboard/ranking — Página de ranking ELO del club
 * Feature: PAD-35
 */

import { useState } from 'react';
import { EloLeaderboard } from '@/components/EloLeaderboard';
import { Trophy, Info } from 'lucide-react';

export default function RankingPage() {
  // En producción este clubId vendrá del contexto de autenticación del club.
  // Por ahora se puede pasar por query param o usar un input temporal.
  const [clubId, setClubId] = useState('');
  const [submittedClubId, setSubmittedClubId] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (clubId.trim()) setSubmittedClubId(clubId.trim());
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Título */}
        <div className="flex items-center gap-3">
          <Trophy className="w-8 h-8 text-yellow-500" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Ranking ELO</h1>
            <p className="text-gray-500 text-sm">
              Posiciones basadas en el sistema de rating ELO estándar
            </p>
          </div>
        </div>

        {/* Info ELO */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex gap-3">
          <Info className="w-5 h-5 text-blue-400 mt-0.5 shrink-0" />
          <div className="text-sm text-blue-700 space-y-1">
            <p className="font-medium">¿Cómo funciona el ELO?</p>
            <ul className="list-disc list-inside space-y-0.5 text-blue-600">
              <li>Rating inicial: <strong>1200</strong></li>
              <li>K=32 para jugadores nuevos (&lt;10 partidos) — sube/baja más rápido</li>
              <li>K=16 para jugadores establecidos (≥10 partidos) — más estable</li>
              <li>Ganarle a un jugador con más ELO que vos da más puntos</li>
            </ul>
          </div>
        </div>

        {/* Selector de club (temporal hasta tener auth) */}
        {!submittedClubId ? (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4"
          >
            <p className="text-sm text-gray-600">
              Ingresá el ID del club para ver su ranking:
            </p>
            <div className="flex gap-3">
              <input
                type="text"
                value={clubId}
                onChange={(e) => setClubId(e.target.value)}
                placeholder="ID del club..."
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                type="submit"
                className="bg-emerald-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-600 transition-colors"
              >
                Ver ranking
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-400">Club: {submittedClubId}</p>
              <button
                onClick={() => { setSubmittedClubId(''); setClubId(''); }}
                className="text-xs text-gray-400 hover:text-gray-600 underline"
              >
                Cambiar club
              </button>
            </div>
            <EloLeaderboard clubId={submittedClubId} />
          </>
        )}
      </div>
    </div>
  );
}
