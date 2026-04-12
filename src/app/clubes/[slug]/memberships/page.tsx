'use client';

import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Plus, Users, CreditCard, Ticket, X } from 'lucide-react';

type Plan = {
  id: string;
  name: string;
  sessions: number;
  price_cents: number;
  duration_days: number;
  active: boolean;
  created_at: string;
};

type PassWithPlan = {
  id: string;
  user_id: string;
  plan_id: string;
  sessions_remaining: number;
  expires_at: string;
  status: string;
  purchased_at: string;
  membership_plans: { name: string; sessions: number } | null;
};

type MembershipsData = {
  club: { id: string; nombre: string };
  plans: Plan[];
  activePasses: PassWithPlan[];
};

function formatMonto(cents: number) {
  return '$' + (cents / 100).toLocaleString('es-AR');
}

function formatFecha(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function MembershipsAdminPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const [data, setData] = useState<MembershipsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    name: '',
    sessions: '',
    price_cents: '',
    duration_days: '30',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/panel/${slug}/memberships`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error cargando membresías');
      setData(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreatePlan(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!form.name || !form.sessions || !form.price_cents) {
      setFormError('Completá todos los campos requeridos.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/panel/${slug}/memberships`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          sessions: Number(form.sessions),
          price_cents: Math.round(Number(form.price_cents) * 100),
          duration_days: Number(form.duration_days),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error creando plan');
      setShowForm(false);
      setForm({ name: '', sessions: '', price_cents: '', duration_days: '30' });
      await loadData();
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <a
              href={`/clubes/${slug}/analytics`}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
              title="Volver"
            >
              <ArrowLeft className="w-4 h-4 text-gray-600" />
            </a>
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <Ticket className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-900 text-sm leading-none">
                {data?.club.nombre ?? slug}
              </p>
              <p className="text-xs text-gray-500">Membresías y Abonos</p>
            </div>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo plan
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && !data ? (
          <div className="text-center py-20 text-gray-400">Cargando membresías...</div>
        ) : (
          <>
            {/* Stats rápidos */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <CreditCard className="w-4 h-4 text-primary-500" />
                  <span className="text-xs text-gray-500">Planes activos</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {data?.plans.filter((p) => p.active).length ?? 0}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-4 h-4 text-blue-500" />
                  <span className="text-xs text-gray-500">Socios activos</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {data?.activePasses.length ?? 0}
                </p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center gap-2 mb-1">
                  <Ticket className="w-4 h-4 text-orange-500" />
                  <span className="text-xs text-gray-500">Sesiones pendientes</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {data?.activePasses.reduce((s, p) => s + p.sessions_remaining, 0) ?? 0}
                </p>
              </div>
            </div>

            {/* Planes */}
            <section className="mb-8">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">Planes de membresía</h2>
              {data && data.plans.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.plans.map((plan) => (
                    <div
                      key={plan.id}
                      className={`bg-white rounded-xl border p-4 ${
                        plan.active ? 'border-gray-200' : 'border-gray-100 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-gray-900 text-sm">{plan.name}</h3>
                        {!plan.active && (
                          <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                            Inactivo
                          </span>
                        )}
                      </div>
                      <p className="text-2xl font-bold text-primary-600 mb-1">
                        {formatMonto(plan.price_cents)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {plan.sessions} sesiones · válido {plan.duration_days} días
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center">
                  <p className="text-gray-500 text-sm">No hay planes creados todavía.</p>
                  <button
                    onClick={() => setShowForm(true)}
                    className="mt-3 text-primary-600 text-sm font-medium hover:underline"
                  >
                    Crear el primero →
                  </button>
                </div>
              )}
            </section>

            {/* Socios activos */}
            <section>
              <h2 className="text-sm font-semibold text-gray-700 mb-3">Socios activos</h2>
              {data && data.activePasses.length > 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 bg-gray-50">
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">
                          Usuario
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-medium text-gray-500">
                          Plan
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">
                          Sesiones restantes
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-medium text-gray-500">
                          Vence
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.activePasses.map((pass) => (
                        <tr key={pass.id} className="border-b border-gray-50 hover:bg-gray-50">
                          <td className="px-4 py-3 font-mono text-xs text-gray-500">
                            {pass.user_id.substring(0, 8)}…
                          </td>
                          <td className="px-4 py-3 text-gray-700">
                            {pass.membership_plans?.name ?? '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold ${
                                pass.sessions_remaining <= 1
                                  ? 'bg-red-100 text-red-600'
                                  : pass.sessions_remaining <= 3
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-green-100 text-green-700'
                              }`}
                            >
                              {pass.sessions_remaining}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-gray-500 text-xs">
                            {formatFecha(pass.expires_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center">
                  <p className="text-gray-500 text-sm">No hay socios activos en este momento.</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Modal: Nuevo plan */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">Nuevo plan de membresía</h3>
              <button
                onClick={() => {
                  setShowForm(false);
                  setFormError('');
                }}
                className="p-1.5 rounded-lg hover:bg-gray-100"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <form onSubmit={handleCreatePlan} className="px-6 py-5 space-y-4">
              {formError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre del plan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="ej. Pase 8 clases/mes"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sesiones <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="8"
                    value={form.sessions}
                    onChange={(e) => setForm((f) => ({ ...f, sessions: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Precio ($) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="15000"
                    value={form.price_cents}
                    onChange={(e) => setForm((f) => ({ ...f, price_cents: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Duración (días)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="30"
                  value={form.duration_days}
                  onChange={(e) => setForm((f) => ({ ...f, duration_days: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setFormError('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  {saving ? 'Guardando...' : 'Crear plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
