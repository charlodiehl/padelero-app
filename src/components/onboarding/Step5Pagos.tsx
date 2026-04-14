'use client';

import { useState } from 'react';
import { CreditCard, Key, Lock, SkipForward } from 'lucide-react';
import { OnboardingStep5 } from '@/types/onboarding';

interface Step5Props {
  data: OnboardingStep5;
  onChange: (data: OnboardingStep5) => void;
  onNext: () => Promise<void>;
  onBack: () => void;
  loading: boolean;
}

export function Step5Pagos({ data, onChange, onNext, onBack, loading }: Step5Props) {
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});

  function update(field: keyof OnboardingStep5, value: boolean | string) {
    onChange({ ...data, [field]: value });
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }));
  }

  function validate(): boolean {
    if (data.skip_payment) return true;
    const newErrors: Partial<Record<keyof OnboardingStep5, string>> = {};
    if (!data.public_key?.trim()) newErrors.public_key = 'La Public Key de MercadoPago es requerida';
    if (!data.access_token?.trim()) newErrors.access_token = 'El Access Token de MercadoPago es requerido';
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
        <h2 className="text-xl font-bold text-gray-900">Configurar pagos</h2>
        <p className="text-sm text-gray-500 mt-1">Conectá MercadoPago para recibir pagos online. Podés hacerlo después si querés.</p>
      </div>

      {/* Opción skip */}
      <div className="border-2 border-dashed border-gray-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="skip_payment"
            checked={data.skip_payment}
            onChange={e => update('skip_payment', e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
          />
          <div>
            <label htmlFor="skip_payment" className="text-sm font-medium text-gray-700 cursor-pointer flex items-center gap-2">
              <SkipForward className="w-4 h-4 text-gray-400" />
              Saltar por ahora — usar pago en efectivo
            </label>
            <p className="text-xs text-gray-400 mt-1">Podés configurar MercadoPago desde tu panel cuando quieras.</p>
          </div>
        </div>
      </div>

      {/* Formulario MercadoPago */}
      {!data.skip_payment && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-xs text-blue-700">
              Encontrás tus credenciales en{' '}
              <strong>MercadoPago → Tu negocio → Configuración → Credenciales</strong>
            </p>
          </div>

          {/* Public Key */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <span className="flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5" />
                Public Key <span className="text-red-500">*</span>
              </span>
            </label>
            <input
              type="text"
              value={data.public_key || ''}
              onChange={e => update('public_key', e.target.value)}
              placeholder="APP_USR-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary-500
                ${errors.public_key ? 'border-red-400' : 'border-gray-300'}`}
            />
            {errors.public_key && <p className="text-red-500 text-xs mt-1">{errors.public_key}</p>}
          </div>

          {/* Access Token */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Access Token <span className="text-red-500">*</span>
              </span>
            </label>
            <input
              type="password"
              value={data.access_token || ''}
              onChange={e => update('access_token', e.target.value)}
              placeholder="APP_USR-xxxxxxxxxxxx"
              className={`w-full px-3 py-2.5 border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary-500
                ${errors.access_token ? 'border-red-400' : 'border-gray-300'}`}
            />
            {errors.access_token && <p className="text-red-500 text-xs mt-1">{errors.access_token}</p>}
            <p className="text-xs text-gray-400 mt-1">Tu Access Token se guarda encriptado y nunca es visible en la plataforma.</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-gray-400">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Integración oficial de MercadoPago — pagos seguros para Argentina.</span>
          </div>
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
          className="flex-1 py-3 bg-green-600 text-white rounded-lg font-semibold text-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? 'Finalizando...' : (data.skip_payment ? 'Finalizar sin pagos →' : 'Conectar y finalizar →')}
        </button>
      </div>
    </div>
  );
}
