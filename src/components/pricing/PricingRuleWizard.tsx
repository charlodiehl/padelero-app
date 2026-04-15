'use client';

import { useState } from 'react';
import { PricingRuleType, CreatePricingRuleInput } from '@/types/pricing';

interface Props {
  canchaId: string;
  clubId: string;
  onCreated: () => void;
  onCancel: () => void;
}

const TIPO_LABELS: Record<PricingRuleType, string> = {
  peak:    '🔥 Hora Pico',
  valley:  '💚 Hora Valle',
  weekend: '📅 Fin de Semana',
  holiday: '🎉 Feriado',
  advance: '⏰ Anticipación',
  surge:   '📈 Surge (por ocupación)',
};

const DIAS_LABELS = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

const STEPS = ['Tipo de regla', 'Condición', 'Precio'];

export default function PricingRuleWizard({ canchaId, clubId, onCreated, onCancel }: Props) {
  const [step, setStep] = useState(0);
  const [tipo, setTipo] = useState<PricingRuleType | null>(null);
  const [nombre, setNombre] = useState('');
  const [precio, setPrecio] = useState('');
  const [diasSemana, setDiasSemana] = useState<number[]>([]);
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFin, setHoraFin] = useState('');
  const [anticipMin, setAnticipMin] = useState('');
  const [anticipMax, setAnticipMax] = useState('');
  const [ocupThreshold, setOcupThreshold] = useState('80');
  const [prioridad, setPrioridad] = useState('5');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleDia(d: number) {
    setDiasSemana(prev =>
      prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]
    );
  }

  async function handleSubmit() {
    if (!tipo || !nombre || !precio) {
      setError('Completá todos los campos obligatorios.');
      return;
    }
    setSaving(true);
    setError('');

    const body: CreatePricingRuleInput = {
      cancha_id: canchaId,
      club_id: clubId,
      nombre,
      tipo,
      precio_ars: parseFloat(precio),
      prioridad: parseInt(prioridad),
      activa: true,
    };

    if (['peak', 'valley', 'weekend'].includes(tipo)) {
      body.dias_semana = diasSemana.length ? diasSemana : null;
      body.hora_inicio = horaInicio || null;
      body.hora_fin = horaFin || null;
    }
    if (tipo === 'advance') {
      body.anticipacion_dias_min = anticipMin ? parseInt(anticipMin) : null;
      body.anticipacion_dias_max = anticipMax ? parseInt(anticipMax) : null;
    }
    if (tipo === 'surge') {
      body.ocupacion_threshold = parseInt(ocupThreshold);
    }

    const res = await fetch(`/api/canchas/${canchaId}/pricing-rules`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    setSaving(false);
    if (res.ok) {
      onCreated();
    } else {
      const data = await res.json();
      setError(data.error ?? 'Error al guardar la regla.');
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Nueva regla de precio</h2>
          {/* Progress steps */}
          <div className="flex gap-2 mt-4">
            {STEPS.map((s, i) => (
              <div key={s} className="flex-1">
                <div className={`h-1.5 rounded-full ${i <= step ? 'bg-blue-600' : 'bg-gray-200'}`} />
                <p className={`text-xs mt-1 ${i === step ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>{s}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6">
          {/* Paso 0: Tipo */}
          {step === 0 && (
            <div className="grid grid-cols-2 gap-3">
              {(Object.keys(TIPO_LABELS) as PricingRuleType[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTipo(t)}
                  className={`p-3 rounded-xl border-2 text-left text-sm transition-all ${
                    tipo === t
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  {TIPO_LABELS[t]}
                </button>
              ))}
            </div>
          )}

          {/* Paso 1: Condición */}
          {step === 1 && tipo && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de la regla *</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={e => setNombre(e.target.value)}
                  placeholder="Ej: Pico viernes noche"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {['peak','valley','weekend'].includes(tipo) && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Días</label>
                    <div className="flex gap-2 flex-wrap">
                      {DIAS_LABELS.map((d, i) => (
                        <button
                          key={d}
                          onClick={() => toggleDia(i)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                            diasSemana.includes(i)
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-gray-300 text-gray-600 hover:border-gray-400'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Hora inicio</label>
                      <input type="time" value={horaInicio} onChange={e => setHoraInicio(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Hora fin</label>
                      <input type="time" value={horaFin} onChange={e => setHoraFin(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                </>
              )}

              {tipo === 'advance' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mínimo de días</label>
                    <input type="number" value={anticipMin} onChange={e => setAnticipMin(e.target.value)}
                      placeholder="0"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Máximo de días</label>
                    <input type="number" value={anticipMax} onChange={e => setAnticipMax(e.target.value)}
                      placeholder="30"
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
              )}

              {tipo === 'surge' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Umbral de ocupación (%) para activar surge
                  </label>
                  <input type="number" min="0" max="100" value={ocupThreshold}
                    onChange={e => setOcupThreshold(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              )}
            </div>
          )}

          {/* Paso 2: Precio */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {tipo === 'surge' ? 'Porcentaje adicional (%)' : 'Precio (ARS) *'}
                </label>
                <div className="relative">
                  {tipo !== 'surge' && (
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">$</span>
                  )}
                  <input
                    type="number"
                    value={precio}
                    onChange={e => setPrecio(e.target.value)}
                    placeholder={tipo === 'surge' ? '10' : '5000'}
                    className={`w-full border border-gray-300 rounded-lg py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${tipo !== 'surge' ? 'pl-7 pr-3' : 'px-3'}`}
                  />
                  {tipo === 'surge' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">%</span>
                  )}
                </div>
                {tipo === 'surge' && (
                  <p className="text-xs text-gray-500 mt-1">Se suma este % sobre el precio base cuando la ocupación supera el umbral.</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prioridad (mayor número = mayor prioridad)</label>
                <input
                  type="number"
                  value={prioridad}
                  onChange={e => setPrioridad(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Resumen */}
              <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-900">
                <p className="font-medium mb-1">Resumen de la regla</p>
                <p><span className="font-medium">Tipo:</span> {tipo ? TIPO_LABELS[tipo] : '-'}</p>
                <p><span className="font-medium">Nombre:</span> {nombre || '-'}</p>
                {tipo !== 'surge' && precio && (
                  <p><span className="font-medium">Precio:</span> ${parseFloat(precio).toLocaleString('es-AR')} ARS</p>
                )}
                {tipo === 'surge' && precio && (
                  <p><span className="font-medium">Incremento:</span> +{precio}%</p>
                )}
              </div>
            </div>
          )}

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t flex justify-between">
          <button
            onClick={step === 0 ? onCancel : () => setStep(s => s - 1)}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
          >
            {step === 0 ? 'Cancelar' : '← Atrás'}
          </button>
          {step < STEPS.length - 1 ? (
            <button
              onClick={() => setStep(s => s + 1)}
              disabled={step === 0 && !tipo}
              className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Siguiente →
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="px-5 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors disabled:opacity-60"
            >
              {saving ? 'Guardando...' : '✓ Guardar regla'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
