'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { OnboardingStep2, CourtConfig, COURT_TYPES, COURT_SURFACES } from '@/types/onboarding';

interface Step2Props {
  data: OnboardingStep2;
  onChange: (data: OnboardingStep2) => void;
  onNext: () => Promise<void>;
  onBack: () => void;
  loading: boolean;
}

const DEFAULT_COURT: CourtConfig = {
  name: '',
  court_type: 'indoor',
  surface: 'cristal',
};

export function Step2Canchas({ data, onChange, onNext, onBack, loading }: Step2Props) {
  const [errors, setErrors] = useState<string[]>([]);

  function addCourt() {
    const newCourt: CourtConfig = { ...DEFAULT_COURT, name: `Cancha ${data.courts.length + 1}` };
    onChange({ courts: [...data.courts, newCourt] });
  }

  function removeCourt(index: number) {
    if (data.courts.length <= 1) return;
    onChange({ courts: data.courts.filter((_, i) => i !== index) });
  }

  function updateCourt(index: number, field: keyof CourtConfig, value: string) {
    const updated = data.courts.map((court, i) =>
      i === index ? { ...court, [field]: value } : court
    );
    onChange({ courts: updated });
    setErrors([]);
  }

  function validate(): boolean {
    const newErrors: string[] = [];
    if (data.courts.length === 0) {
      newErrors.push('Agregá al menos una cancha');
    }
    data.courts.forEach((court, i) => {
      if (!court.name.trim()) newErrors.push(`Cancha ${i + 1}: nombre requerido`);
    });
    setErrors(newErrors);
    return newErrors.length === 0;
  }

  async function handleNext() {
    if (!validate()) return;
    await onNext();
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Configurar canchas</h2>
        <p className="text-sm text-gray-500 mt-1">¿Cuántas canchas tiene tu club? Podés agregar más desde tu panel después.</p>
      </div>

      {/* Lista de canchas */}
      <div className="space-y-4">
        {data.courts.map((court, index) => (
          <div key={index} className="p-4 border border-gray-200 rounded-xl bg-white">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-700">Cancha {index + 1}</span>
              <button
                onClick={() => removeCourt(index)}
                disabled={data.courts.length <= 1}
                className="text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Nombre */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Nombre</label>
                <input
                  type="text"
                  value={court.name}
                  onChange={e => updateCourt(index, 'name', e.target.value)}
                  placeholder="Ej: Cancha Central, Indoor A"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Tipo */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Tipo</label>
                  <select
                    value={court.court_type}
                    onChange={e => updateCourt(index, 'court_type', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                  >
                    {COURT_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>

                {/* Superficie */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Superficie</label>
                  <select
                    value={court.surface}
                    onChange={e => updateCourt(index, 'surface', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
                  >
                    {COURT_SURFACES.map(s => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Agregar cancha */}
      <button
        onClick={addCourt}
        className="w-full py-2.5 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-primary-400 hover:text-primary-600 transition-colors flex items-center justify-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Agregar cancha
      </button>

      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          {errors.map((e, i) => <p key={i} className="text-red-600 text-xs">{e}</p>)}
        </div>
      )}

      {/* Navegación */}
      <div className="flex gap-3">
        <button
          onClick={onBack}
          disabled={loading}
          className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold text-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          ← Atrás
        </button>
        <button
          onClick={handleNext}
          disabled={loading}
          className="flex-1 py-3 bg-primary-600 text-white rounded-lg font-semibold text-sm hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Guardando...' : 'Continuar →'}
        </button>
      </div>
    </div>
  );
}
