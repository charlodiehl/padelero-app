'use client';

import { useState } from 'react';
import { Clock } from 'lucide-react';
import { OnboardingStep3, DayHours, DAYS_OF_WEEK } from '@/types/onboarding';

interface Step3Props {
  data: OnboardingStep3;
  onChange: (data: OnboardingStep3) => void;
  onNext: () => Promise<void>;
  onBack: () => void;
  loading: boolean;
}

export function Step3Horarios({ data, onChange, onNext, onBack, loading }: Step3Props) {
  const [error, setError] = useState('');

  function updateDay(dayOfWeek: number, field: keyof DayHours, value: boolean | string) {
    const updated = data.hours.map(h =>
      h.day_of_week === dayOfWeek ? { ...h, [field]: value } : h
    );
    onChange({ hours: updated });
    setError('');
  }

  function getDay(dayOfWeek: number): DayHours {
    return data.hours.find(h => h.day_of_week === dayOfWeek) || {
      day_of_week: dayOfWeek,
      is_open: false,
      open_time: '08:00',
      close_time: '22:00',
    };
  }

  function validate(): boolean {
    const openDays = data.hours.filter(h => h.is_open);
    if (openDays.length === 0) {
      setError('Seleccioná al menos un día de operación');
      return false;
    }
    for (const day of openDays) {
      if (day.open_time >= day.close_time) {
        setError('El horario de cierre debe ser posterior al de apertura');
        return false;
      }
    }
    return true;
  }

  async function handleNext() {
    if (!validate()) return;
    await onNext();
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Horarios de apertura</h2>
        <p className="text-sm text-gray-500 mt-1">¿Cuándo está abierto tu club? Activá los días y configurá los horarios.</p>
      </div>

      {/* Lista de días */}
      <div className="space-y-3">
        {DAYS_OF_WEEK.map(({ day, label }) => {
          const dayData = getDay(day);
          return (
            <div
              key={day}
              className={`p-4 border rounded-xl transition-colors ${dayData.is_open ? 'border-primary-200 bg-primary-50' : 'border-gray-200 bg-white'}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* Toggle */}
                  <button
                    onClick={() => updateDay(day, 'is_open', !dayData.is_open)}
                    className={`relative w-11 h-6 rounded-full transition-colors focus:outline-none
                      ${dayData.is_open ? 'bg-primary-600' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform
                      ${dayData.is_open ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                  <span className={`text-sm font-semibold ${dayData.is_open ? 'text-primary-700' : 'text-gray-500'}`}>
                    {label}
                  </span>
                </div>

                {dayData.is_open && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="time"
                      value={dayData.open_time}
                      onChange={e => updateDay(day, 'open_time', e.target.value)}
                      className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                    <span className="text-gray-400 text-sm">a</span>
                    <input
                      type="time"
                      value={dayData.close_time}
                      onChange={e => updateDay(day, 'close_time', e.target.value)}
                      className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                )}

                {!dayData.is_open && (
                  <span className="text-xs text-gray-400">Cerrado</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-red-600 text-xs">{error}</p>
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
