'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart2,
  TrendingUp,
  Users,
  DollarSign,
  Calendar,
  Trophy,
  ArrowLeft,
} from 'lucide-react';

type DayData = {
  fecha: string;
  total: number;
  confirmadas: number;
  monto: number;
};

type CanchaData = {
  nombre: string;
  count: number;
  monto: number;
};

type HoraData = {
  hora: string;
  count: number;
};

type Totales = {
  total_reservas: number;
  confirmadas: number;
  canceladas: number;
  pendientes: number;
  total_monto: number;
  jugadores_unicos: number;
  torneos: number;
};

type AnalyticsData = {
  club: { nombre: string };
  periodo: { desde: string; hasta: string };
  totales: Totales;
  reservasPorDia: DayData[];
  rankingCanchas: CanchaData[];
  distribucionHoras: HoraData[];
};

function BarChartSimple({
  data,
  valueKey,
  labelKey,
  color = 'bg-primary-500',
  formatValue = (v: number) => String(v),
}: {
  data: Record<string, unknown>[];
  valueKey: string;
  labelKey: string;
  color?: string;
  formatValue?: (v: number) => string;
}) {
  const max = Math.max(...data.map((d) => (d[valueKey] as number) || 0), 1);
  return (
    <div className="space-y-2">
      {data.map((d, i) => {
        const value = (d[valueKey] as number) || 0;
        const pct = Math.round((value / max) * 100);
        return (
          <div key={i} className="flex items-center gap-3">
            <span className="text-xs text-gray-500 w-16 shrink-0 text-right">
              {d[labelKey] as string}
            </span>
            <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
              <div
                className={`${color} h-full rounded-full flex items-center justify-end pr-2 transition-all`}
                style={{ width: `${pct}%` }}
              >
                {pct > 20 && (
                  <span className="text-white text-xs font-medium">
                    {formatValue(value)}
                  </span>
                )}
              </div>
            </div>
            {pct <= 20 && (
              <span className="text-xs text-gray-700 font-medium w-12">
                {formatValue(value)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function VerticalBarChart({
  data,
  labelKey,
  valueKey,
  color = 'bg-primary-500',
}: {
  data: Record<string, unknown>[];
  labelKey: string;
  valueKey: string;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => (d[valueKey] as number) || 0), 1);
  return (
    <div className="flex items-end gap-1 h-32 pt-4">
      {data.map((d, i) => {
        const value = (d[valueKey] as number) || 0;
        const pct = Math.round((value / max) * 100);
        return (
          <div key={i} className="flex flex-col items-center flex-1 min-w-0 gap-1">
            <span className="text-xs text-gray-500 font-medium">{value > 0 ? value : ''}</span>
            <div className="w-full flex flex-col justify-end" style={{ height: '80px' }}>
              <div
                className={`${color} rounded-t w-full transition-all`}
                style={{ height: `${Math.max(pct, 4)}%` }}
              />
            </div>
            <span className="text-xs text-gray-400 truncate w-full text-center">
              {(d[labelKey] as string).substring(8, 10)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function formatMonto(n: number) {
  return '$' + n.toLocaleString('es-AR');
}

function formatFechaShort(f: string) {
  const d = new Date(f + 'T12:00:00');
  return d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
}

export default function ClubAnalyticsPage({ params }: { params: { slug: string } }) {
  const { slug } = params;

  const today = new Date().toISOString().split('T')[0];
  const thirtyDaysAgo = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  })();

  const [desde, setDesde] = useState(thirtyDaysAgo);
  const [hasta, setHasta] = useState(today);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/panel/${slug}/analytics?desde=${desde}&hasta=${hasta}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error cargando analytics');
      setData(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, [slug, desde, hasta]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totales = data?.totales;
  const tasaOcupacion =
    totales && totales.total_reservas > 0
      ? Math.round((totales.confirmadas / totales.total_reservas) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a
              href={`/panel/${slug}`}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              title="Volver al panel"
            >
              <ArrowLeft className="w-4 h-4 text-gray-600" />
            </a>
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <BarChart2 className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm leading-none">
                {data?.club.nombre ?? slug}
              </p>
              <p className="text-xs text-gray-500">Analytics</p>
            </div>
          </div>

          {/* Filtro de fechas */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <input
              type="date"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
              className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <span className="text-gray-400 text-xs">—</span>
            <input
              type="date"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
              className="text-sm border border-gray-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="text-center py-20 text-gray-400">Cargando analytics...</div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-primary-500" />
                  <span className="text-xs text-gray-500">Total reservas</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {totales?.total_reservas ?? 0}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {totales?.confirmadas ?? 0} confirmadas
                </p>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <DollarSign className="w-4 h-4 text-green-500" />
                  <span className="text-xs text-gray-500">Ingresos</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {formatMonto(totales?.total_monto ?? 0)}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">confirmadas</p>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span className="text-xs text-gray-500">Jugadores únicos</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {totales?.jugadores_unicos ?? 0}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">en el período</p>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-4 h-4 text-orange-500" />
                  <span className="text-xs text-gray-500">Tasa ocupación</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">{tasaOcupacion}%</p>
                <p className="text-xs text-gray-400 mt-0.5">sobre reservas totales</p>
              </div>
            </div>

            {/* Segunda fila de stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-xs text-gray-500 mb-1">Pendientes</p>
                <p className="text-xl font-bold text-yellow-600">{totales?.pendientes ?? 0}</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <p className="text-xs text-gray-500 mb-1">Canceladas</p>
                <p className="text-xl font-bold text-red-500">{totales?.canceladas ?? 0}</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-1 mb-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-500" />
                  <p className="text-xs text-gray-500">Torneos</p>
                </div>
                <p className="text-xl font-bold text-gray-900">{totales?.torneos ?? 0}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Reservas por día */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">
                  Reservas por día
                </h3>
                {data && data.reservasPorDia.length > 0 ? (
                  data.reservasPorDia.length <= 31 ? (
                    <VerticalBarChart
                      data={data.reservasPorDia}
                      labelKey="fecha"
                      valueKey="total"
                      color="bg-primary-500"
                    />
                  ) : (
                    <BarChartSimple
                      data={data.reservasPorDia.slice(-14).map((d) => ({
                        ...d,
                        label: formatFechaShort(d.fecha),
                      }))}
                      valueKey="total"
                      labelKey="label"
                    />
                  )
                ) : (
                  <p className="text-gray-400 text-sm text-center py-8">Sin datos</p>
                )}
              </div>

              {/* Ranking de canchas */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">
                  Ranking de canchas
                </h3>
                {data && data.rankingCanchas.length > 0 ? (
                  <BarChartSimple
                    data={data.rankingCanchas}
                    valueKey="count"
                    labelKey="nombre"
                    color="bg-blue-500"
                    formatValue={(v) => `${v} res.`}
                  />
                ) : (
                  <p className="text-gray-400 text-sm text-center py-8">Sin datos</p>
                )}
              </div>

              {/* Horarios pico */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">
                  Horarios pico
                </h3>
                {data && data.distribucionHoras.length > 0 ? (
                  <BarChartSimple
                    data={data.distribucionHoras}
                    valueKey="count"
                    labelKey="hora"
                    color="bg-orange-400"
                    formatValue={(v) => `${v}`}
                  />
                ) : (
                  <p className="text-gray-400 text-sm text-center py-8">Sin datos</p>
                )}
              </div>

              {/* Resumen del período */}
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-700 mb-4">
                  Distribución de estados
                </h3>
                {totales && totales.total_reservas > 0 ? (
                  <div className="space-y-3">
                    {[
                      {
                        label: 'Confirmadas',
                        count: totales.confirmadas,
                        color: 'bg-green-500',
                      },
                      {
                        label: 'Pendientes',
                        count: totales.pendientes,
                        color: 'bg-yellow-400',
                      },
                      {
                        label: 'Canceladas',
                        count: totales.canceladas,
                        color: 'bg-red-400',
                      },
                    ].map(({ label, count, color }) => {
                      const pct = Math.round((count / totales.total_reservas) * 100);
                      return (
                        <div key={label}>
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>{label}</span>
                            <span>
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div
                              className={`${color} h-full rounded-full`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm text-center py-8">Sin reservas en el período</p>
                )}
              </div>
            </div>

            <p className="text-center text-xs text-gray-400 mt-6">
              Período: {formatFechaShort(desde)} — {formatFechaShort(hasta)}
            </p>
          </>
        )}
      </main>
    </div>
  );
}
