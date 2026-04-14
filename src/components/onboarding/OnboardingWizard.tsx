'use client';

import { useState, useEffect } from 'react';
import { WizardProgress } from './WizardProgress';
import { Step1ClubInfo } from './Step1ClubInfo';
import { Step2Canchas } from './Step2Canchas';
import { Step3Horarios } from './Step3Horarios';
import { Step4Precios } from './Step4Precios';
import { Step5Pagos } from './Step5Pagos';
import { WizardComplete } from './WizardComplete';
import {
  OnboardingData,
  OnboardingStep1,
  OnboardingStep2,
  OnboardingStep3,
  OnboardingStep4,
  OnboardingStep5,
  DAYS_OF_WEEK,
} from '@/types/onboarding';

const WIZARD_STEPS = ['Info del club', 'Canchas', 'Horarios', 'Precios', 'Pagos'];
const STORAGE_KEY = 'padelero_onboarding';

const DEFAULT_DATA: OnboardingData = {
  current_step: 1,
  step1: {
    name: '',
    address: '',
    city: '',
    province: '',
    phone: '',
    logo_url: '',
    description: '',
  },
  step2: {
    courts: [{ name: 'Cancha 1', court_type: 'indoor', surface: 'cristal' }],
  },
  step3: {
    hours: DAYS_OF_WEEK.map(({ day }) => ({
      day_of_week: day,
      is_open: day !== 0, // Abierto Lun-Sáb por defecto
      open_time: '08:00',
      close_time: '22:00',
    })),
  },
  step4: {
    price_per_hour: 0,
    has_peak_pricing: false,
    has_member_pricing: false,
  },
  step5: {
    skip_payment: true,
    public_key: '',
    access_token: '',
  },
};

export function OnboardingWizard() {
  const [data, setData] = useState<OnboardingData>(DEFAULT_DATA);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);

  // Restaurar desde localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as OnboardingData;
        setData(parsed);
      }
    } catch {
      // Ignorar errores de parsing
    }
  }, []);

  // Guardar en localStorage en cada cambio
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignorar errores de escritura
    }
  }, [data]);

  async function saveStep(step: number, stepData: OnboardingStep1 | OnboardingStep2 | OnboardingStep3 | OnboardingStep4 | OnboardingStep5): Promise<boolean> {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/club/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step,
          club_id: data.club_id,
          data: stepData,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Error al guardar. Intentá de nuevo.');
        return false;
      }

      // Guardar club_id si se acaba de crear
      if (json.club_id && !data.club_id) {
        setData(prev => ({ ...prev, club_id: json.club_id }));
      }

      if (json.completed) {
        // Limpiar localStorage
        localStorage.removeItem(STORAGE_KEY);
        setCompleted(true);
      }

      return true;
    } catch (err) {
      console.error('[wizard] Error saving step:', err);
      setError('Error de conexión. Verificá tu internet e intentá de nuevo.');
      return false;
    } finally {
      setLoading(false);
    }
  }

  function goToStep(step: number) {
    setData(prev => ({ ...prev, current_step: step }));
    setError('');
  }

  async function handleStep1Next() {
    const ok = await saveStep(1, data.step1!);
    if (ok) goToStep(2);
  }

  async function handleStep2Next() {
    const ok = await saveStep(2, data.step2!);
    if (ok) goToStep(3);
  }

  async function handleStep3Next() {
    const ok = await saveStep(3, data.step3!);
    if (ok) goToStep(4);
  }

  async function handleStep4Next() {
    const ok = await saveStep(4, data.step4!);
    if (ok) goToStep(5);
  }

  async function handleStep5Next() {
    const ok = await saveStep(5, data.step5!);
    if (!ok) return;
    // completed se setea desde saveStep si json.completed === true
  }

  if (completed && data.club_id) {
    return (
      <WizardComplete
        clubId={data.club_id}
        clubName={data.step1?.name || 'Tu club'}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra de progreso */}
      <WizardProgress
        currentStep={data.current_step}
        totalSteps={5}
        steps={WIZARD_STEPS}
      />

      {/* Error global */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {/* Pasos */}
      {data.current_step === 1 && (
        <Step1ClubInfo
          data={data.step1!}
          onChange={step1 => setData(prev => ({ ...prev, step1 }))}
          onNext={handleStep1Next}
          loading={loading}
        />
      )}

      {data.current_step === 2 && (
        <Step2Canchas
          data={data.step2!}
          onChange={step2 => setData(prev => ({ ...prev, step2 }))}
          onNext={handleStep2Next}
          onBack={() => goToStep(1)}
          loading={loading}
        />
      )}

      {data.current_step === 3 && (
        <Step3Horarios
          data={data.step3!}
          onChange={step3 => setData(prev => ({ ...prev, step3 }))}
          onNext={handleStep3Next}
          onBack={() => goToStep(2)}
          loading={loading}
        />
      )}

      {data.current_step === 4 && (
        <Step4Precios
          data={data.step4!}
          onChange={step4 => setData(prev => ({ ...prev, step4 }))}
          onNext={handleStep4Next}
          onBack={() => goToStep(3)}
          loading={loading}
        />
      )}

      {data.current_step === 5 && (
        <Step5Pagos
          data={data.step5!}
          onChange={step5 => setData(prev => ({ ...prev, step5 }))}
          onNext={handleStep5Next}
          onBack={() => goToStep(4)}
          loading={loading}
        />
      )}

      {/* Footer de ayuda */}
      <p className="text-center text-xs text-gray-400">
        Tu progreso se guarda automáticamente. Podés continuar después.
      </p>
    </div>
  );
}
