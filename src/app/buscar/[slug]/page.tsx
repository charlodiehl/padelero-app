'use client';

import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Ticket, CheckCircle, Loader2 } from 'lucide-react';

type Plan = {
  id: string;
  name: string;
  sessions: number;
  price_cents: number;
  duration_days: number;
  active: boolean;
};

type ClubInfo = {
  id: string;
  nombre: string;
};

function formatMonto(cents: number) {
  return '$' + (cents / 100).toLocaleString('es-AR');
}

export default function ClubMembershipsPlayerPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const [club, setClub] = useState<ClubInfo | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [successPlanId, setSuccessPlanId] = useState<string | null>(null);

  // Mock user_id — in production this comes from Supabase Auth session
  const MOCK_USER_ID = 'demo-user-id';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/panel/${slug}/memberships`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error cargando planes');
      setClub(json.club);
      setPlans((json.plans as Plan[]).filter((p) => p.active));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handlePurchase(planId: string) {
    setPurchasing(planId);
    try {
      const res = await fetch('/api/memberships/purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: MOCK_USER_ID, plan_id: planId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Error al comprar');
      setSuccessPlanId(planId);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : 'Error al procesar la compra');
    } finally {
      setPurchasing(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center gap-3">
          <a
            href="/buscar"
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
              {club?.nombre ?? slug}
            </p>
            <p className="text-xs text-gray-500">Planes de membresía</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-gray-400">Cargando planes...</div>
        ) : plans.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <Ticket className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Este club no tiene planes de membresía disponibles.</p>
          </div>
        ) : (
          <>
            <h1 className="text-xl font-bold text-gray-900 mb-2">
              Planes disponibles en {club?.nombre}
            </h1>
            <p className="text-sm text-gray-500 mb-6">
              Adquirí un pase y reservá sin pagar cada vez.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {plans.map((plan) => {
                const bought = successPlanId === plan.id;
                const loading = purchasing === plan.id;
                return (
                  <div
                    key={plan.id}
                    className={`bg-white rounded-2xl border p-6 shadow-sm transition-all ${
                      bought
                        ? 'border-primary-400 bg-primary-50'
                        : 'border-gray-200 hover:border-primary-300'
                    }`}
                  >
                    <h2 className="font-bold text-gray-900 mb-1">{plan.name}</h2>
                    <p className="text-3xl font-extrabold text-primary-600 mb-1">
                      {formatMonto(plan.price_cents)}
                    </p>
                    <p className="text-sm text-gray-500 mb-5">
                      {plan.sessions} sesiones · válido {plan.duration_days} días
                    </p>

                    {bought ? (
                      <div className="flex items-center gap-2 text-primary-700 text-sm font-medium">
                        <CheckCircle className="w-5 h-5" />
                        ¡Pase adquirido!
                      </div>
                    ) : (
                      <button
                        onClick={() => handlePurchase(plan.id)}
                        disabled={!!purchasing}
                        className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-xl hover:bg-primary-700 disabled:opacity-60 transition-colors"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Procesando...
                          </>
                        ) : (
                          'Comprar pase'
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
