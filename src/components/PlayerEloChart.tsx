'use client';

/**
 * PlayerEloChart — Gráfico SVG de evolución ELO del jugador (últimos 30 días)
 * Sin dependencias externas. Feature: PAD-39
 */

interface DataPoint {
  elo: number;
  date: string;
}

interface Props {
  data: DataPoint[];
  height?: number;
}

export function PlayerEloChart({ data, height = 120 }: Props) {
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-gray-400 text-sm bg-gray-50 rounded-xl"
        style={{ height }}
      >
        Sin partidos en los últimos 30 días
      </div>
    );
  }

  const width = 600;
  const paddingX = 40;
  const paddingY = 16;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const elos = data.map((d) => d.elo);
  const minElo = Math.min(...elos) - 20;
  const maxElo = Math.max(...elos) + 20;
  const eloRange = maxElo - minElo || 1;

  function toX(i: number) {
    return paddingX + (i / Math.max(data.length - 1, 1)) * chartW;
  }

  function toY(elo: number) {
    return paddingY + chartH - ((elo - minElo) / eloRange) * chartH;
  }

  const points = data.map((d, i) => `${toX(i)},${toY(d.elo)}`).join(' ');
  const areaPoints = [
    `${toX(0)},${paddingY + chartH}`,
    ...data.map((d, i) => `${toX(i)},${toY(d.elo)}`),
    `${toX(data.length - 1)},${paddingY + chartH}`,
  ].join(' ');

  const firstElo = data[0].elo;
  const lastElo = data[data.length - 1].elo;
  const delta = lastElo - firstElo;
  const isPositive = delta >= 0;

  // Y-axis labels (3 ticks)
  const yTicks = [minElo + 20, (minElo + 20 + maxElo - 20) / 2, maxElo - 20].map(Math.round);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full"
        style={{ height }}
        aria-label="Gráfico evolución ELO"
      >
        {/* Grid lines */}
        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={paddingX}
              y1={toY(tick)}
              x2={width - paddingX}
              y2={toY(tick)}
              stroke="#f0f0f0"
              strokeWidth="1"
            />
            <text
              x={paddingX - 4}
              y={toY(tick) + 4}
              textAnchor="end"
              fontSize="10"
              fill="#9ca3af"
            >
              {tick}
            </text>
          </g>
        ))}

        {/* Area fill */}
        <polygon
          points={areaPoints}
          fill={isPositive ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)'}
        />

        {/* Line */}
        <polyline
          points={points}
          fill="none"
          stroke={isPositive ? '#10b981' : '#ef4444'}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Last point dot */}
        {data.length > 0 && (
          <circle
            cx={toX(data.length - 1)}
            cy={toY(lastElo)}
            r="4"
            fill={isPositive ? '#10b981' : '#ef4444'}
          />
        )}
      </svg>

      {/* Delta badge */}
      <div className="flex items-center justify-end mt-1">
        <span
          className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            isPositive
              ? 'bg-emerald-50 text-emerald-600'
              : 'bg-red-50 text-red-500'
          }`}
        >
          {isPositive ? '+' : ''}{delta} pts en 30 días
        </span>
      </div>
    </div>
  );
}
