'use client';

/**
 * MonthlyEloChart — Gráfico SVG de evolución ELO mensual (últimos 12 meses)
 * Sin dependencias externas. Feature: PAD-212
 */

import type { MonthlyDataPoint } from '@/app/api/players/[id]/stats/monthly/route';

interface Props {
  months: MonthlyDataPoint[];
  height?: number;
}

export function MonthlyEloChart({ months, height = 160 }: Props) {
  if (months.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-gray-400 text-sm bg-gray-50 rounded-xl"
        style={{ height }}
      >
        Sin datos de evolución mensual
      </div>
    );
  }

  const width = 600;
  const paddingX = 44;
  const paddingY = 20;
  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const elos = months.map((m) => m.avgElo);
  const minElo = Math.min(...elos) - 30;
  const maxElo = Math.max(...elos) + 30;
  const eloRange = maxElo - minElo || 1;

  function toX(i: number) {
    return paddingX + (i / Math.max(months.length - 1, 1)) * chartW;
  }
  function toY(elo: number) {
    return paddingY + chartH - ((elo - minElo) / eloRange) * chartH;
  }

  const linePoints = months.map((m, i) => `${toX(i)},${toY(m.avgElo)}`).join(' ');
  const areaPoints = [
    `${toX(0)},${paddingY + chartH}`,
    ...months.map((m, i) => `${toX(i)},${toY(m.avgElo)}`),
    `${toX(months.length - 1)},${paddingY + chartH}`,
  ].join(' ');

  const first = months[0].avgElo;
  const last = months[months.length - 1].avgElo;
  const isUp = last >= first;
  const color = isUp ? '#10b981' : '#ef4444';
  const colorBg = isUp ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)';

  const yTicks = [Math.round(minElo + 30), Math.round((minElo + maxElo) / 2), Math.round(maxElo - 30)];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} aria-label="Evolución ELO mensual">
        {/* Grid */}
        {yTicks.map((tick) => (
          <g key={tick}>
            <line x1={paddingX} y1={toY(tick)} x2={width - paddingX} y2={toY(tick)} stroke="#f0f0f0" strokeWidth="1" />
            <text x={paddingX - 4} y={toY(tick) + 4} textAnchor="end" fontSize="9" fill="#9ca3af">{tick}</text>
          </g>
        ))}

        {/* X-axis labels (cada 2 meses para evitar overlap) */}
        {months.map((m, i) => {
          if (months.length > 6 && i % 2 !== 0) return null;
          return (
            <text key={m.month} x={toX(i)} y={height - 2} textAnchor="middle" fontSize="9" fill="#9ca3af">
              {m.label.split(' ')[0]}
            </text>
          );
        })}

        {/* Area */}
        <polygon points={areaPoints} fill={colorBg} />

        {/* Line */}
        <polyline points={linePoints} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {/* Dots */}
        {months.map((m, i) => (
          <circle key={m.month} cx={toX(i)} cy={toY(m.avgElo)} r="3" fill={color} />
        ))}
      </svg>
    </div>
  );
}
