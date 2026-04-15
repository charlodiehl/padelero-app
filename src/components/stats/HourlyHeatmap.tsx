'use client';

/**
 * HourlyHeatmap — Heatmap de winrate por hora del día.
 * Feature: PAD-212
 */

interface HourStat {
  hour: number;
  games: number;
  winrate: number;
}

interface Props {
  hourlyStats: HourStat[];
}

function getColor(winrate: number, games: number): string {
  if (games === 0) return '#f9fafb';
  if (winrate >= 70) return '#059669'; // emerald-600
  if (winrate >= 55) return '#34d399'; // emerald-400
  if (winrate >= 45) return '#fbbf24'; // amber-400
  if (winrate >= 30) return '#f87171'; // red-400
  return '#ef4444';                    // red-500
}

export function HourlyHeatmap({ hourlyStats }: Props) {
  if (hourlyStats.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-4">Sin suficientes datos</p>;
  }

  const hourMap = new Map(hourlyStats.map((h) => [h.hour, h]));
  // Mostrar horas de 6 a 23 (horario pádel)
  const hours = Array.from({ length: 18 }, (_, i) => i + 6);

  return (
    <div className="w-full">
      <div className="flex gap-1 flex-wrap">
        {hours.map((h) => {
          const stat = hourMap.get(h);
          const bg = stat ? getColor(stat.winrate, stat.games) : '#f3f4f6';
          const label = `${h}h`;
          return (
            <div key={h} className="flex flex-col items-center" style={{ minWidth: 32 }}>
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold text-white"
                style={{ backgroundColor: bg }}
                title={stat ? `${stat.winrate}% (${stat.games} partidos)` : 'Sin datos'}
              >
                {stat ? `${stat.winrate}%` : '—'}
              </div>
              <span className="text-[9px] text-gray-400 mt-0.5">{label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3 mt-3 flex-wrap">
        <span className="text-xs text-gray-400">Win rate por hora:</span>
        {[
          { color: '#059669', label: '≥70%' },
          { color: '#34d399', label: '55–70%' },
          { color: '#fbbf24', label: '45–55%' },
          { color: '#f87171', label: '30–45%' },
          { color: '#ef4444', label: '<30%' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1">
            <div className="w-3 h-3 rounded" style={{ backgroundColor: color }} />
            <span className="text-[10px] text-gray-500">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
