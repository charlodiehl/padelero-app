'use client';

import { useEffect, useState } from 'react';
import { Plus, ChevronDown, ChevronRight } from 'lucide-react';
import PricingRuleCard from '@/components/pricing/PricingRuleCard';
import PricingRuleWizard from '@/components/pricing/PricingRuleWizard';
import PricingHeatmap from '@/components/pricing/PricingHeatmap';
import PriceSimulator from '@/components/pricing/PriceSimulator';
import { PricingRule, HeatmapSlot } from '@/types/pricing';

// ---------------------------------------------------------------------------
// Datos mock mientras no hay auth real — reemplazar con contexto de sesión
// ---------------------------------------------------------------------------
const MOCK_CLUB_ID = '73b7ae89-de37-4256-a74c-b0ff6e1c53d2';
const MOCK_CANCHAS = [
  { id: '1367522d-ff9d-4fd3-8c2f-57cfa265739e', nombre: 'Cancha 1', precio_base: 28000 },
];

export default function PreciosDashboardPage() {
  const clubId = MOCK_CLUB_ID;
  const canchas = MOCK_CANCHAS;

  const [selectedCancha, setSelectedCancha] = useState(canchas[0]);
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);

  const [heatmap, setHeatmap] = useState<HeatmapSlot[]>([]);
  const [loadingHeatmap, setLoadingHeatmap] = useState(false);
  const [heatmapOpen, setHeatmapOpen] = useState(false);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<PricingRule | undefined>();

  // Cargar reglas cuando cambia la cancha seleccionada
  useEffect(() => {
    if (!selectedCancha) return;
    setLoadingRules(true);
    fetch(`/api/canchas/${selectedCancha.id}/pricing-rules`)
      .then((r) => r.json())
      .then((j) => setRules(j.rules ?? []))
      .catch(() => setRules([]))
      .finally(() => setLoadingRules(false));
  }, [selectedCancha]);

  // Cargar heatmap cuando se abre la sección
  useEffect(() => {
    if (!heatmapOpen) return;
    setLoadingHeatmap(true);
    const semana = new Date().toISOString().slice(0, 10);
    fetch(`/api/clubs/${clubId}/pricing-heatmap?semana=${semana}`)
      .then((r) => r.json())
      .then((j) => setHeatmap(j.heatmap ?? []))
      .catch(() => setHeatmap([]))
      .finally(() => setLoadingHeatmap(false));
  }, [heatmapOpen, clubId]);

  function handleSaveRule(rule: PricingRule) {
    setRules((prev) => {
      const idx = prev.findIndex((r) => r.id === rule.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = rule;
        return next;
      }
      return [...prev, rule];
    });
    setWizardOpen(false);
    setEditingRule(undefined);
  }

  async function handleDelete(id: string) {
    if (!confirm('¿Eliminar esta regla?')) return;
    await fetch(`/api/pricing-rules/${id}`, { method: 'DELETE' });
    setRules((prev) => prev.filter((r) => r.id !== id));
  }

  async function handleToggle(id: string, activa: boolean) {
    await fetch(`/api/pricing-rules/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activa }),
    });
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, activa } : r))
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Precios Dinámicos</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Configurá reglas de precio por hora, día y demanda
          </p>
        </div>
        <button
          onClick={() => { setEditingRule(undefined); setWizardOpen(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nueva regla
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">

        {/* Selector de cancha */}
        {canchas.length > 1 && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Cancha</label>
            <div className="flex flex-wrap gap-2">
              {canchas.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCancha(c)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                    selectedCancha.id === c.id
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-300 text-gray-700 hover:border-gray-400'
                  }`}
                >
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Reglas activas */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-800">
              Reglas activas
              {rules.length > 0 && (
                <span className="ml-2 text-xs text-gray-400 font-normal">
                  {rules.filter((r) => r.activa).length} activas / {rules.length} total
                </span>
              )}
            </h2>
          </div>

          {loadingRules ? (
            <div className="text-sm text-gray-400 py-8 text-center">Cargando reglas…</div>
          ) : rules.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-gray-200 rounded-xl py-12 text-center">
              <p className="text-gray-400 text-sm">
                No hay reglas de precio configuradas para {selectedCancha.nombre}.
              </p>
              <button
                onClick={() => { setEditingRule(undefined); setWizardOpen(true); }}
                className="mt-3 text-green-600 hover:text-green-700 text-sm font-medium"
              >
                + Crear primera regla
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {rules
                .sort((a, b) => b.prioridad - a.prioridad)
                .map((rule) => (
                  <PricingRuleCard
                    key={rule.id}
                    rule={rule}
                    onEdit={(r) => { setEditingRule(r); setWizardOpen(true); }}
                    onDelete={handleDelete}
                    onToggle={handleToggle}
                  />
                ))}
            </div>
          )}
        </section>

        {/* Simulador de precio */}
        <PriceSimulator
          canchaId={selectedCancha.id}
          canchaName={selectedCancha.nombre}
        />

        {/* Heatmap de precios */}
        <section>
          <button
            onClick={() => setHeatmapOpen(!heatmapOpen)}
            className="flex items-center gap-2 text-base font-semibold text-gray-800 hover:text-gray-900 transition-colors"
          >
            {heatmapOpen ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
            Heatmap de precios — semana actual
          </button>

          {heatmapOpen && (
            <div className="mt-3 bg-white border rounded-xl p-4">
              {loadingHeatmap ? (
                <div className="text-sm text-gray-400 py-8 text-center">
                  Calculando precios…
                </div>
              ) : (
                <PricingHeatmap
                  heatmap={heatmap}
                  canchas={canchas}
                />
              )}
            </div>
          )}
        </section>
      </main>

      {/* Wizard modal */}
      {wizardOpen && (
        <PricingRuleWizard
          canchaId={selectedCancha.id}
          clubId={clubId}
          rule={editingRule}
          onClose={() => { setWizardOpen(false); setEditingRule(undefined); }}
          onSave={handleSaveRule}
        />
      )}
    </div>
  );
}
