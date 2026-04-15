'use client';

import { useEffect, useState } from 'react';
import { PricingRule, PricingRuleType } from '@/types/pricing';
import PricingHeatmap from './PricingHeatmap';
import PricingRuleWizard from './PricingRuleWizard';
import PriceSimulator from './PriceSimulator';

interface Props {
  clubId: string;
  canchaId: string;
  canchaName?: string;
}

const TIPO_LABELS: Record<PricingRuleType, string> = {
  peak:    '🔥 Hora Pico',
  valley:  '💚 Hora Valle',
  weekend: '📅 Fin de Semana',
  holiday: '🎉 Feriado',
  advance: '⏰ Anticipación',
  surge:   '📈 Surge',
};

export default function PricingDashboard({ clubId, canchaId, canchaName }: Props) {
  const [rules, setRules] = useState<PricingRule[]>([]);
  const [showWizard, setShowWizard] = useState(false);
  const [activeTab, setActiveTab] = useState<'heatmap' | 'reglas' | 'simulador'>('heatmap');
  const [loading, setLoading] = useState(false);
  const [surgeRule, setSurgeRule] = useState<PricingRule | null>(null);

  async function loadRules() {
    setLoading(true);
    const res = await fetch(`/api/canchas/${canchaId}/pricing-rules`);
    if (res.ok) {
      const data: PricingRule[] = await res.json();
      setRules(data);
      setSurgeRule(data.find(r => r.tipo === 'surge') ?? null);
    }
    setLoading(false);
  }

  useEffect(() => { loadRules(); }, [canchaId]);

  async function toggleSurge() {
    if (!surgeRule) return;
    const res = await fetch(`/api/canchas/${canchaId}/pricing-rules/${surgeRule.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activa: !surgeRule.activa }),
    });
    if (res.ok) loadRules();
  }

  async function deleteRule(ruleId: string) {
    if (!confirm('¿Seguro que querés eliminar esta regla?')) return;
    await fetch(`/api/canchas/${canchaId}/pricing-rules/${ruleId}`, { method: 'DELETE' });
    loadRules();
  }

  async function toggleRule(rule: PricingRule) {
    const res = await fetch(`/api/canchas/${canchaId}/pricing-rules/${rule.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activa: !rule.activa }),
    });
    if (res.ok) loadRules();
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200">
      {/* Header */}
      <div className="p-6 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Precios Dinámicos</h2>
          {canchaName && <p className="text-sm text-gray-500 mt-0.5">{canchaName}</p>}
        </div>
        <div className="flex items-center gap-3">
          {/* Toggle Surge Pricing */}
          {surgeRule && (
            <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-xl px-4 py-2">
              <span className="text-sm text-orange-800 font-medium">📈 Surge pricing</span>
              <button
                onClick={toggleSurge}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  surgeRule.activa ? 'bg-orange-500' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    surgeRule.activa ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-xs text-orange-600">
                {surgeRule.activa ? 'ON' : 'OFF'}
              </span>
            </div>
          )}
          <button
            onClick={() => setShowWizard(true)}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 transition-colors"
          >
            + Nueva regla
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {(['heatmap', 'reglas', 'simulador'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab === 'heatmap' ? '🗓 Heatmap' : tab === 'reglas' ? '📋 Reglas' : '🔮 Simulador'}
          </button>
        ))}
      </div>

      <div className="p-6">
        {/* Heatmap */}
        {activeTab === 'heatmap' && (
          <PricingHeatmap clubId={clubId} />
        )}

        {/* Lista de reglas */}
        {activeTab === 'reglas' && (
          <div>
            {loading ? (
              <div className="text-center py-8 text-gray-500">Cargando reglas...</div>
            ) : rules.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-400 text-sm mb-3">No hay reglas configuradas</p>
                <button
                  onClick={() => setShowWizard(true)}
                  className="text-blue-600 text-sm hover:underline"
                >
                  Crear primera regla →
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {rules.map(rule => (
                  <div
                    key={rule.id}
                    className={`flex items-center justify-between p-4 rounded-xl border transition-colors ${
                      rule.activa ? 'border-gray-200 bg-white' : 'border-gray-100 bg-gray-50 opacity-60'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">{rule.nombre}</span>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {TIPO_LABELS[rule.tipo]}
                        </span>
                        <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
                          Prioridad {rule.prioridad}
                        </span>
                      </div>
                      <div className="flex gap-3 mt-1 text-xs text-gray-500">
                        {rule.tipo !== 'surge' ? (
                          <span>${rule.precio_ars.toLocaleString('es-AR')} ARS</span>
                        ) : (
                          <span>+{rule.precio_ars}% (umbral: {rule.ocupacion_threshold}%)</span>
                        )}
                        {rule.hora_inicio && rule.hora_fin && (
                          <span>{rule.hora_inicio} – {rule.hora_fin}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleRule(rule)}
                        className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                          rule.activa ? 'bg-green-500' : 'bg-gray-300'
                        }`}
                      >
                        <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${rule.activa ? 'translate-x-6' : 'translate-x-1'}`} />
                      </button>
                      <button
                        onClick={() => deleteRule(rule.id)}
                        className="text-gray-400 hover:text-red-500 transition-colors text-sm px-2"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Simulador */}
        {activeTab === 'simulador' && (
          <PriceSimulator canchaId={canchaId} />
        )}
      </div>

      {/* Wizard modal */}
      {showWizard && (
        <PricingRuleWizard
          canchaId={canchaId}
          clubId={clubId}
          onCreated={() => { setShowWizard(false); loadRules(); }}
          onCancel={() => setShowWizard(false)}
        />
      )}
    </div>
  );
}
