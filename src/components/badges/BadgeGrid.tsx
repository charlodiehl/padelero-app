'use client';

import { useState, useEffect, useCallback } from 'react';
import { BadgeWithProgress, BadgeDefinition, CATEGORIA_LABEL, BadgeCategoria } from '@/types/badge';
import { BadgeCard } from './BadgeCard';
import { BadgeCelebrationModal } from './BadgeCelebrationModal';

interface BadgeGridProps {
  playerId: string;
}

const CATEGORIAS: BadgeCategoria[] = ['partidos', 'elo', 'torneos', 'social', 'club'];

export function BadgeGrid({ playerId }: BadgeGridProps) {
  const [badges, setBadges] = useState<BadgeWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategoria, setActiveCategoria] = useState<BadgeCategoria | 'todos'>('todos');
  const [celebratingBadge, setCelebratingBadge] = useState<BadgeDefinition | null>(null);

  const fetchBadges = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/players/${playerId}/badges`);
      if (!res.ok) throw new Error('Error cargando badges');
      const data = await res.json();
      setBadges(data.badges ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, [playerId]);

  useEffect(() => {
    fetchBadges();
  }, [fetchBadges]);

  const filtered = activeCategoria === 'todos'
    ? badges
    : badges.filter((b) => b.badge.categoria === activeCategoria);

  const earned = badges.filter((b) => b.earned).length;
  const total = badges.length;

  function handleShare(slug: string) {
    const url = `/api/players/${playerId}/badges/${slug}/share-image`;
    window.open(url, '_blank');
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16 text-gray-500">
        <p>{error}</p>
        <button onClick={fetchBadges} className="mt-4 text-blue-600 underline text-sm">
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Resumen */}
      <div className="mb-6 p-4 bg-blue-50 rounded-2xl flex items-center justify-between">
        <div>
          <p className="text-sm text-blue-700 font-medium">Logros desbloqueados</p>
          <p className="text-3xl font-extrabold text-blue-900">
            {earned}
            <span className="text-lg font-normal text-blue-400">/{total}</span>
          </p>
        </div>
        <div className="w-16 h-16 relative">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="#dbeafe" strokeWidth="3.5" />
            <circle
              cx="18" cy="18" r="15.9" fill="none" stroke="#3b82f6" strokeWidth="3.5"
              strokeDasharray={`${total > 0 ? (earned / total) * 100 : 0} 100`}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-blue-700">
            {total > 0 ? Math.round((earned / total) * 100) : 0}%
          </span>
        </div>
      </div>

      {/* Filtro por categoría */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
        <button
          onClick={() => setActiveCategoria('todos')}
          className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors
            ${activeCategoria === 'todos' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          Todos
        </button>
        {CATEGORIAS.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategoria(cat)}
            className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors
              ${activeCategoria === cat ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            {CATEGORIA_LABEL[cat]}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <p className="text-center text-gray-400 py-8">No hay badges en esta categoría.</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {filtered.map((item) => (
            <BadgeCard
              key={item.badge.id}
              data={item}
              playerId={playerId}
              onShare={handleShare}
            />
          ))}
        </div>
      )}

      {/* Modal de celebración */}
      <BadgeCelebrationModal
        badge={celebratingBadge}
        playerId={playerId}
        onClose={() => setCelebratingBadge(null)}
        onShare={handleShare}
      />
    </div>
  );
}
