'use client';

/**
 * WinrateBar — Barra de winrate W/L visual.
 * Feature: PAD-212
 */

interface Props {
  wins: number;
  losses: number;
  size?: 'sm' | 'md';
}

export function WinrateBar({ wins, losses, size = 'md' }: Props) {
  const total = wins + losses;
  if (total === 0) {
    return <div className="text-xs text-gray-400">Sin partidos</div>;
  }
  const winPct = Math.round((wins / total) * 100);
  const h = size === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div className="w-full">
      <div className={`w-full ${h} rounded-full bg-gray-100 overflow-hidden`}>
        <div
          className={`${h} rounded-full bg-emerald-500 transition-all`}
          style={{ width: `${winPct}%` }}
        />
      </div>
      <div className="flex justify-between mt-1 text-xs text-gray-500">
        <span className="text-emerald-600 font-medium">{wins}V</span>
        <span className="font-semibold text-gray-700">{winPct}%</span>
        <span className="text-red-500 font-medium">{losses}D</span>
      </div>
    </div>
  );
}
