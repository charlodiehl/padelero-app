'use client';

import { useState } from 'react';
import { Building2, MapPin, Phone, AlignLeft, Upload } from 'lucide-react';
import { OnboardingStep1, ARGENTINA_PROVINCES } from '@/types/onboarding';

interface Step1Props {
  data: OnboardingStep1;
  onChange: (data: OnboardingStep1) => void;
  onNext: () => Promise<void>;
  loading: boolean;
}

export function Step1ClubInfo({ data, onChange, onNext, loading }: Step1Props) {
  const [errors, setErrors] = useState<Partial<Record<keyof OnboardingStep1, string>>>({});

  function validate(): boolean {
    const newErrors: Partial<Record<keyof OnboardingStep1, string>> = {};
    if (!data.name.trim()) newErrors.name = 'El nombre es requerido';
    if (!data.city.trim()) newErrors.city = 'La ciudad es requerida';
    if (!data.province) newErrors.province = 'La provincia es requerida';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleNext() {
    if (!validate()) return;
    await onNext();
  }

  function update(field: keyof OnboardingStep1, value: string) {
    onChange({ ...data, [field]: value });
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Información del club</h2>
        <p className="text-sm text-gray-500 mt-1">Contanos sobre tu club. Esta información aparecerá en el perfil público.</p>
      </div>

      {/* Nombre */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Nombre del club <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={data.name}
            onChange={e => update('name', e.target.value)}
            placeholder="Ej: Padelero Club Central"
            className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500
              ${errors.name ? 'border-red-400' : 'border-gray-300'}`}
          />
        </div>
        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
      </div>

      {/* Dirección */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Dirección</label>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={data.address}
            onChange={e => update('address', e.target.value)}
            placeholder="Ej: Av. Corrientes 1234"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Ciudad y Provincia */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Ciudad <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={data.city}
            onChange={e => update('city', e.target.value)}
            placeholder="Ej: Buenos Aires"
            className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500
              ${errors.city ? 'border-red-400' : 'border-gray-300'}`}
          />
          {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Provincia <span className="text-red-500">*</span>
          </label>
          <select
            value={data.province}
            onChange={e => update('province', e.target.value)}
            className={`w-full px-3 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white
              ${errors.province ? 'border-red-400' : 'border-gray-300'}`}
          >
            <option value="">Seleccionar...</option>
            {ARGENTINA_PROVINCES.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          {errors.province && <p className="text-red-500 text-xs mt-1">{errors.province}</p>}
        </div>
      </div>

      {/* Teléfono */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono / WhatsApp</label>
        <div className="relative">
          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="tel"
            value={data.phone}
            onChange={e => update('phone', e.target.value)}
            placeholder="Ej: +54 11 1234-5678"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Logo URL */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Logo del club (URL)</label>
        <div className="relative">
          <Upload className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="url"
            value={data.logo_url || ''}
            onChange={e => update('logo_url', e.target.value)}
            placeholder="https://... (por ahora solo URL externa)"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <p className="text-xs text-gray-400 mt-1">Podés agregar el logo después desde tu perfil de club.</p>
      </div>

      {/* Descripción */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Descripción breve</label>
        <div className="relative">
          <AlignLeft className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
          <textarea
            value={data.description}
            onChange={e => update('description', e.target.value)}
            rows={3}
            placeholder="Contanos qué hace especial a tu club..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
          />
        </div>
      </div>

      {/* Botón siguiente */}
      <button
        onClick={handleNext}
        disabled={loading}
        className="w-full py-3 bg-primary-600 text-white rounded-lg font-semibold text-sm hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Guardando...' : 'Continuar →'}
      </button>
    </div>
  );
}
