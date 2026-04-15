'use client';

import { useEffect, useState } from 'react';
import { BadgeWithProgress } from '@/types/badge';

interface MiniBadgesProps {
  playerId: string;
  max?: number;
}

/** Mini-badges para mostrar en la card del jugador (los 3 más raros) */
export function MiniBadges({ playerId, max = 3 }: MiniBadgesProps) {
  const [topBadges, setTopBadges] = useState<BadgeWithProgress[]>([]);

  useEffect(() => {
    fetch(`/api/players/${playerId}/badges`)
      .then((r) => r.json())
      .then((data) => {
        const RAREZA_RANK: Record<string, number> = {
          legendary: 4,
          epic:      3,
          rare:      2,
          common:    1,
        };
        const earned = (data.badges as BadgeWithProgress[])
          .filter((b) => b.earned)
          .sort((a, b) => (RAREZA_RANK[b.badge.rareza] ?? 0) - (RAREZA_RANK[a.badge.rareza] ?? 0))
          .slice(0, max);
        setTopBadges(earned);
      })
      .catch(() => {});
  }, [playerId, max]);

  if (topBadges.length === 0) return null;

  return (
    <div className="flex items-center gap-1" title="Logros destacados">
      {topBadges.map((item) => (
        <span
          key={item.badge.id}
          className="text-lg leading-none"
          title={item.badge.nombre}
        >
          {item.badge.icono_emoji}
        </span>
      ))}
    </div>
  );
}
