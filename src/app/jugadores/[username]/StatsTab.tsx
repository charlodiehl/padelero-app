'use client';

/**
 * StatsTab — Tab de estadísticas avanzadas en el perfil del jugador.
 * Feature: PAD-212 — Estadísticas Avanzadas del Jugador (F30)
 */

import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Clock, Trophy, Zap } from 'lucide-react';
import { MonthlyEloChart } from '@/components/stats/MonthlyEloChart';
import { WinrateBar } from '@/components/stats/WinrateBar';
import { HourlyHeatmap } from '@/components/stats/HourlyHeatmap';
import { H2HSearch } from '@/components/stats/H2HSearch';
import type { PlayerStatsResponse } from '@/app/api/players/[id]/stats/route';
import type { MonthlyStatsResponse } from '@/app/api/players/[id]/stats/monthly/route';
import type { PatternsResponse } from '@/app/api/players/[id]/stats/patterns/route';

interface Props {
  userId: string;
}

export function StatsTab({ userId }: Props) {
  const [stats, setStats] = useState<PlayerStatsResponse | null>(null);
  const [monthly, setMonthly] = useState<MonthlyStatsResponse | null>(null);
  const [patterns, setPatterns] = useState<PatternsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const [statsRes, monthlyRes, patternsRes] = await Promise.all([
        fetch(`/api/players/${userId}/stats`),
        fetch(`/api/players/${userId}/stats/monthly`),
        fetch(`/api/players/${userId}/stats/patterns`),
      ]);

      const [statsData, monthlyData, patternsData] = await Promise.all([
        statsRes.ok ? statsRes.json() : null,
        monthlyRes.ok ? monthlyRes.json() : null,
        patternsRes.ok ? patternsRes.json() : null,
      ]);

      setStats(statsData);
      setMonthly(monthlyData);
      setPatterns(patternsData);
      setLoading(false);
    }
    load();
  }, [userId]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="w-6 h-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const noData = !stats || stats.totalGames === 0;

  if (noData) {
    return (
      <div className="text-center py-12 text-gray-400">
        <Trophy className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Todavía no hay partidos registrados.</p>
        <p className="text-xs mt-1">Las estadísticas aparecerán cuando juegues tus primeros partidos.</p>
      </div>
    );
  }

  const streakIcon = stats.streakType === 'win'
    ? <TrendingUp className="w-4 h-4 text-emerald-500" />
    : stats.streakType === 'loss'
    ? <TrendingDown className="w-4 h-4 text-red-400" />
    : <Minus className="w-4 h-4 text-gray-400" />;

  const streakLabel = stats.streakType === 'win'
    ? `Racha de ${stats.streakCount} victorias`
    : stats.streakType === 'loss'
    ? `Racha de ${stats.streakCount} derrotas`
    : 'Sin racha activa';

  return (
    <div className="space-y-5 pb-6">

      {/* Resumen general */}
      <section>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Resumen</h3>
        <div className="grid grid-cols-2 gap-3">
          {/* Win rate general */}
          <div className="bg-white border border-gray-100 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-2">Win rate general</p>
            <WinrateBar wins={stats.wins} losses={stats.losses} />
          </div>

          {/* Racha */}
          <div className="bg-white border border-gray-100 rounded-2xl p-4 flex flex-col justify-between">
            <p className="text-xs text-gray-400 mb-2">Racha actual</p>
            <div className="flex items-center gap-2">
              {streakIcon}
              <span className="text-sm font-semibold text-gray-800">{streakLabel}</span>
            </div>
          </div>

          {/* Últimos 30 días */}
          <div className="bg-white border border-gray-100 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-2">Últimos 30 días</p>
            {stats.gamesLast30 > 0 ? (
              <WinrateBar wins={stats.winsLast30} losses={stats.gamesLast30 - stats.winsLast30} size="sm" />
            ) : (
              <p className="text-xs text-gray-400">Sin partidos</p>
            )}
          </div>

          {/* Últimos 90 días */}
          <div className="bg-white border border-gray-100 rounded-2xl p-4">
            <p className="text-xs text-gray-400 mb-2">Últimos 90 días</p>
            {stats.gamesLast90 > 0 ? (
              <WinrateBar wins={stats.winsLast90} losses={stats.gamesLast90 - stats.winsLast90} size="sm" />
            ) : (
              <p className="text-xs text-gray-400">Sin partidos</p>
            )}
          </div>

          {/* Ranking global */}
          {stats.rankingGlobal && (
            <div className="bg-white border border-gray-100 rounded-2xl p-4">
              <p className="text-xs text-gray-400 mb-1">Ranking global</p>
              <p className="text-2xl font-bold text-gray-800">#{stats.rankingGlobal}</p>
            </div>
          )}

          {/* Ranking club */}
          {stats.rankingClub && (
            <div className="bg-white border border-gray-100 rounded-2xl p-4">
              <p className="text-xs text-gray-400 mb-1">Ranking en club principal</p>
              <p className="text-2xl font-bold text-gray-800">#{stats.rankingClub}</p>
            </div>
          )}
        </div>
      </section>

      {/* Evolución ELO mensual */}
      {monthly && monthly.months.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Evolución ELO (12 meses)</h3>
            {monthly.eloChange12m !== 0 && (
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                monthly.eloTrend === 'up'
                  ? 'bg-emerald-50 text-emerald-600'
                  : monthly.eloTrend === 'down'
                  ? 'bg-red-50 text-red-500'
                  : 'bg-gray-100 text-gray-500'
              }`}>
                {monthly.eloChange12m > 0 ? '+' : ''}{monthly.eloChange12m} pts
              </span>
            )}
          </div>
          <div className="bg-white border border-gray-100 rounded-2xl p-4">
            <MonthlyEloChart months={monthly.months} height={160} />

            {/* Tabla mensual compacta */}
            <div className="mt-4 space-y-1.5">
              {monthly.months.slice(-6).map((m) => (
                <div key={m.month} className="flex items-center gap-2 text-sm">
                  <span className="text-xs text-gray-400 w-16 shrink-0">{m.label}</span>
                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full"
                      style={{ width: `${m.winrate}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-600 w-10 text-right">{m.winrate}%</span>
                  <span className="text-xs text-gray-400 w-14 text-right">{m.gamesPlayed}p jugados</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Patrones de juego */}
      {patterns && (
        <section>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            <Clock className="inline w-4 h-4 mr-1 -mt-0.5" />
            Patrones de juego
          </h3>
          <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-4">

            {/* Insights rápidos */}
            <div className="grid grid-cols-2 gap-3">
              {patterns.bestHour && (
                <div className="bg-emerald-50 rounded-xl p-3">
                  <p className="text-xs text-emerald-600 font-medium mb-1">Mejor hora</p>
                  <p className="text-lg font-bold text-emerald-700">{patterns.bestHour.hour}:00h</p>
                  <p className="text-xs text-emerald-600">{patterns.bestHour.winrate}% win rate</p>
                </div>
              )}
              {patterns.bestDay && (
                <div className="bg-blue-50 rounded-xl p-3">
                  <p className="text-xs text-blue-600 font-medium mb-1">Mejor día</p>
                  <p className="text-lg font-bold text-blue-700">{patterns.bestDay.dayName}</p>
                  <p className="text-xs text-blue-600">{patterns.bestDay.winrate}% win rate</p>
                </div>
              )}
              {patterns.worstHour && patterns.worstHour.hour !== patterns.bestHour?.hour && (
                <div className="bg-red-50 rounded-xl p-3">
                  <p className="text-xs text-red-500 font-medium mb-1">Hora difícil</p>
                  <p className="text-lg font-bold text-red-600">{patterns.worstHour.hour}:00h</p>
                  <p className="text-xs text-red-500">{patterns.worstHour.winrate}% win rate</p>
                </div>
              )}
              {patterns.bestClub && (
                <div className="bg-purple-50 rounded-xl p-3">
                  <p className="text-xs text-purple-600 font-medium mb-1">Mejor club</p>
                  <p className="text-sm font-bold text-purple-700 truncate">{patterns.bestClub.clubId}</p>
                  <p className="text-xs text-purple-600">{patterns.bestClub.winrate}% win rate</p>
                </div>
              )}
            </div>

            {/* Heatmap por hora */}
            {patterns.hourlyStats.length > 0 && (
              <div>
                <p className="text-xs text-gray-400 mb-2">Win rate por hora del día</p>
                <HourlyHeatmap hourlyStats={patterns.hourlyStats} />
              </div>
            )}

            {/* Win rate por día de semana */}
            {patterns.dailyStats.length > 0 && (
              <div>
                <p className="text-xs text-gray-400 mb-2">Win rate por día de semana</p>
                <div className="space-y-1.5">
                  {patterns.dailyStats.map((d) => (
                    <div key={d.dow} className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 w-12 shrink-0">{d.dayName.slice(0, 3)}</span>
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${d.winrate}%`,
                            backgroundColor: d.winrate >= 60 ? '#10b981' : d.winrate >= 45 ? '#fbbf24' : '#ef4444',
                          }}
                        />
                      </div>
                      <span className="text-xs text-gray-600 w-8 text-right">{d.winrate}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Head-to-Head */}
      <section>
        <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          <Zap className="inline w-4 h-4 mr-1 -mt-0.5" />
          Head-to-Head con rival
        </h3>
        <div className="bg-white border border-gray-100 rounded-2xl p-4">
          <H2HSearch playerId={userId} />
        </div>
      </section>

    </div>
  );
}
