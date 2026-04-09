'use client';

import { useState, useEffect, useCallback } from 'react';
import { Calendar, Clock, CheckCircle, XCircle, DollarSign, Users, LayoutGrid } from 'lucide-react';

type Reserva = {
  id: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  precio_total: number;
  estado: string;
  motivo_bloqueo: string | null;
  created_at: string;
  cancha: { nombre: string; tipo: string } | null;
};

type Cancha = {
  id: string;
  nombre: string;
  tipo: string;
  superficie: string;
  precio_custom: number | null;
  activa: boolean;
};

type ClubInfo = {
  nombre: string;
  slug: string;
  horario_apertura: string;
  horario_cierre: string;
  precio_base: number;
};

export default function PanelClubPage({ params }: { params: { slug: string } }) {
  const { slug } = params;

  const [tab, setTab] = useState<'reservas' | 'canchas' | 'caja'>('reservas');
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [canchas, setCanchas] = useState<Cancha[]>([]);
  const [clubInfo, setClubInfo] = useState<ClubInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fechaFiltro, setFechaFiltro] = useState(new Date().toISOString().split('T')[0]);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadReservas = useCallback(async () => {
    setLoading(true);
    try {
      const [reservasRes, canchasRes] = await Promise.all([
        fetch(`/api/panel/${slug}/reservas?fecha=${fechaFiltro}`),
        fetch(`/api/canchas?slug=${slug}`),
      ]);
      const reservasData = await reservasRes.json();
      const canchasData = await canchasRes.json();

      if (reservasData.error) throw new Error(reservasData.error);
      setReservas(reservasData.reservas);
      setCanchas(canchasData.canchas ?? []);
      if (reservasData.club) setClubInfo(reservasData.club);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error cargando datos');
    } finally {
      setLoading(false);
    }
  }, [slug, fechaFiltro]);

  useEffect(() => {
    loadReservas();
  }, [loadReservas]);

  async function actualizarEstado(reservaId: string, estado: string) {
    setUpdatingId(reservaId);
    try {
      const res = await fetch(`/api/panel/${slug}/reservas/${reservaId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estado }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReservas((prev) =>
        prev.map((r) => (r.id === reservaId ? { ...r, estado } : r))
      );
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error actualizando');
    } finally {
      setUpdatingId(null);
    }
  }

  function formatHora(hora: string) {
    return hora.substring(0, 5);
  }

  function formatFecha(fecha: string) {
    const d = new Date(fecha + 'T12:00:00');
    return d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function getNombreCliente(reserva: Reserva) {
    if (!reserva.motivo_bloqueo) return 'Sin nombre';
    const parts = reserva.motivo_bloqueo.split(' - ');
    return parts[0] || 'Sin nombre';
  }

  function getTelefonoCliente(reserva: Reserva) {
    if (!reserva.motivo_bloqueo) return '';
    const parts = reserva.motivo_bloqueo.split(' - ');
    return parts[1] || '';
  }

  const reservasHoy = reservas.filter((r) => r.fecha === fechaFiltro);
  const totalCaja = reservasHoy
    .filter((r) => r.estado === 'confirmada')
    .reduce((sum, r) => sum + r.precio_total, 0);
  const pendientesCobro = reservasHoy.filter((r) => r.estado === 'confirmada').length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">P</span>
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm leading-none">
                {clubInfo?.nombre ?? slug}
              </p>
              <p className="text-xs text-gray-500">Panel de administración</p>
            </div>
          </div>
          <a href="/buscar" className="text-sm text-primary-600 hover:underline">
            Ver app pública
          </a>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {/* Stats cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Calendar className="w-4 h-4 text-primary-500" />
              <span className="text-xs text-gray-500">Reservas hoy</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{reservasHoy.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-green-500" />
              <span className="text-xs text-gray-500">Total confirmado</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              ${totalCaja.toLocaleString('es-AR')}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-blue-500" />
              <span className="text-xs text-gray-500">Canchas activas</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{canchas.length}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit">
          {(['reservas', 'canchas', 'caja'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${
                tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {t === 'caja' ? 'Panel de Caja' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {/* TAB: Reservas */}
        {tab === 'reservas' && (
          <div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={fechaFiltro}
                  onChange={(e) => setFechaFiltro(e.target.value)}
                  className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <span className="text-sm text-gray-500">{reservasHoy.length} reservas</span>
            </div>

            {loading ? (
              <div className="text-center py-12 text-gray-400">Cargando reservas...</div>
            ) : reservasHoy.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
                <p className="text-gray-500">No hay reservas para esta fecha</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reservasHoy
                  .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))
                  .map((reserva) => (
                    <div
                      key={reserva.id}
                      className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center shrink-0">
                          <Clock className="w-5 h-5 text-primary-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 text-sm">
                            {formatHora(reserva.hora_inicio)} — {formatHora(reserva.hora_fin)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {reserva.cancha?.nombre ?? '—'} · {getNombreCliente(reserva)}
                            {getTelefonoCliente(reserva) && ` · ${getTelefonoCliente(reserva)}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-semibold text-gray-900">
                          ${reserva.precio_total.toLocaleString('es-AR')}
                        </span>
                        <span
                          className={`text-xs px-2 py-1 rounded-full font-medium ${
                            reserva.estado === 'confirmada'
                              ? 'bg-green-100 text-green-700'
                              : reserva.estado === 'cancelada'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}
                        >
                          {reserva.estado}
                        </span>
                        {reserva.estado !== 'cancelada' && (
                          <button
                            disabled={updatingId === reserva.id}
                            onClick={() =>
                              actualizarEstado(
                                reserva.id,
                                reserva.estado === 'confirmada' ? 'cancelada' : 'confirmada'
                              )
                            }
                            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                            title={reserva.estado === 'confirmada' ? 'Cancelar' : 'Confirmar'}
                          >
                            {reserva.estado === 'confirmada' ? (
                              <XCircle className="w-4 h-4 text-red-500" />
                            ) : (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: Canchas */}
        {tab === 'canchas' && (
          <div>
            <h3 className="text-base font-semibold text-gray-900 mb-4">
              Canchas configuradas ({canchas.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {canchas.map((cancha) => (
                <div
                  key={cancha.id}
                  className="bg-white rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center">
                      <LayoutGrid className="w-5 h-5 text-gray-500" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{cancha.nombre}</p>
                      <p className="text-xs text-gray-500 capitalize">
                        {cancha.tipo} · {cancha.superficie.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    {cancha.precio_custom && (
                      <span className="text-sm font-semibold text-primary-700">
                        ${cancha.precio_custom.toLocaleString('es-AR')} / turno
                      </span>
                    )}
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${
                        cancha.activa ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {cancha.activa ? 'Activa' : 'Inactiva'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: Panel de Caja */}
        {tab === 'caja' && (
          <div>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <input
                  type="date"
                  value={fechaFiltro}
                  onChange={(e) => setFechaFiltro(e.target.value)}
                  className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            {/* Resumen caja */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
              <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wide">
                Resumen del día — {formatFecha(fechaFiltro)}
              </h3>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-gray-900">{reservasHoy.length}</p>
                  <p className="text-xs text-gray-500">Total reservas</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {reservasHoy.filter((r) => r.estado === 'confirmada').length}
                  </p>
                  <p className="text-xs text-gray-500">Confirmadas</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-500">
                    {reservasHoy.filter((r) => r.estado === 'cancelada').length}
                  </p>
                  <p className="text-xs text-gray-500">Canceladas</p>
                </div>
              </div>
              <div className="border-t border-gray-100 pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Monto confirmado</span>
                  <span className="text-xl font-bold text-green-700">
                    ${totalCaja.toLocaleString('es-AR')}
                  </span>
                </div>
              </div>
            </div>

            {/* Lista de caja */}
            <div className="space-y-2">
              {reservasHoy
                .filter((r) => r.estado !== 'cancelada')
                .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))
                .map((reserva) => (
                  <div
                    key={reserva.id}
                    className="flex items-center justify-between bg-white rounded-xl border border-gray-200 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-gray-900 w-24">
                        {formatHora(reserva.hora_inicio)}
                      </span>
                      <span className="text-sm text-gray-600">
                        {reserva.cancha?.nombre} · {getNombreCliente(reserva)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-sm text-gray-900">
                        ${reserva.precio_total.toLocaleString('es-AR')}
                      </span>
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          reserva.estado === 'confirmada'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {reserva.estado === 'confirmada' ? 'Cobrado' : 'Pendiente'}
                      </span>
                    </div>
                  </div>
                ))}
              {reservasHoy.filter((r) => r.estado !== 'cancelada').length === 0 && (
                <p className="text-gray-400 text-center py-8">Sin movimientos para esta fecha</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
