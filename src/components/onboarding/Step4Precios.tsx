'use client';

import { useState } from 'react';
import { DollarSign, Clock, Users } from 'lucide-react';
import { OnboardingStep4 } from '@/types/onboarding';

interface Step4Props {
  data: OnboardingStep4;
  onChange: (data: OnboardingStep4) => void;
  onNext: () => Promise<void>;
  onBack: () => void;
  loading: boolean;
}

export function Step4Precios({ data, onChange, onNext, onBack, loading }: Step4Props) {
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});

  function update(field: keyof OnboardingStep4, value: boolean | number | string) {
    onChange({ ...data, [field]: value });
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  }

  function validate(): boolean {
    const newErrors: Partial<Record<string, string>> = {};
    if (!data.price_per_hour || data.price_per_hour <= 0) {
      newErrors.price_per_hour = 'El precio por hora es requerido';
    }
    if (data.has_peak_pricing) {
      if (!data.peak_price_per_hour || data.peak_price_per_hour <= 0) {
        newErrors.peak_price_per_hour = 'El precio pico es requerido';
      }
      if (!data.peak_start_time) newErrors.peak_start_time = 'Horario pico requerido';
      if (!data.peak_end_time) newErrors.peak_end_time = 'Horario pico requerido';
    }
    if (data.has_member_pricing) {
      if (!data.member_price_per_hour || data.member_price_per_hour <= 0) {
        newErrors.member_price_per_hour = 'El precio socio es requerido';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleNext() {
    if (!validate()) return;
    await onNext();
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Precios</h2>
        <p className="text-sm text-gray-500 mt-1">Configurá los precios de tus canchas. Estos se muestran en la búsqueda.</p>
      </div>

      {/* Precio base */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Precio por hora (ARS) <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="number"
            min={0}
            step={100}
            value={data.price_per_hour || ''}
            onChange={e => update('price_per_hour', Number(e.target.value))}
            placeholder="Ej: 15000"
            className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500
              ${errors.price_per_hour ? 'border-red-400' : 'border-gray-300'}`}
          />
        </div>
        {errors.price_per_hour && <p className="text-red-500 text-xs mt-1">{errors.price_per_hour}</p>}
      </div>

      {/* Precio pico */}
      <div className="border border-gray-200 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Precio pico (peak hours)</span>
          </div>
          <button
            onClick={() => update('has_peak_pricing', !data.has_peak_pricing)}
            className={`relative w-11 h-6 rounded-full transition-colors
              ${data.has_peak_pricing ? 'bg-primary-600' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform
              ${data.has_peak_pricing ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>

        {data.has_peak_pricing && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Precio pico (ARS/hora)</label>
              <input
                type="number"
                min={0}
                step={100}
                value={data.peak_price_per_hour || ''}
                onChange={e => update('peak_price_per_hour', Number(e.target.value))}
                placeholder="Ej: 20000"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500
                  ${errors.peak_price_per_hour ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.peak_price_per_hour && <p className="text-red-500 text-xs mt-1">{errors.peak_price_per_hour}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Desde</label>
                <input
                  type="time"
                  value={data.peak_start_time || ''}
                  onChange={e => update('peak_start_time', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500
                    ${errors.peak_start_time ? 'border-red-400' : 'border-gray-300'}`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Hasta</label>
                <input
                  type="time"
                  value={data.peak_end_time || ''}
                  onChange={e => update('peak_end_time', e.target.value)}
                  className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500
                    ${errors.peak_end_time ? 'border-red-400' : 'border-gray-300'}`}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Precio socio */}
      <div className="border border-gray-200 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Precio para socios</span>
          </div>
          <button
            onClick={() => update('has_member_pricing', !data.has_member_pricing)}
            className={`relative w-11 h-6 rounded-full transition-colors
              ${data.has_member_pricing ? 'bg-primary-600' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform
              ${data.has_member_pricing ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>

        {data.has_member_pricing && (
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Precio socio (ARS/hora)</label>
            <input
              type="number"
              min={0}
              step={100}
              value={data.member_price_per_hour || ''}
              onChange={e => update('member_price_per_hour', Number(e.target.value))}
              placeholder="Ej: 12000"
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500
                ${errors.member_price_per_hour ? 'border-red-400' : 'border-gray-300'}`}
            />
            {errors.member_price_per_hour && <p className="text-red-500 text-xs mt-1">{errors.member_price_per_hour}</p>}
            <p className="text-xs text-gray-400 mt-1">Solo si tenés planes de membresía activos (Feature 9)</p>
          </div>
        )}
      </div>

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
