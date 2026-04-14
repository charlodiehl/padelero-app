'use client';

import { Check } from 'lucide-react';

interface WizardProgressProps {
  currentStep: number;
  totalSteps: number;
  steps: string[];
}

export function WizardProgress({ currentStep, totalSteps, steps }: WizardProgressProps) {
  return (
    <div className="w-full">
      {/* Barra de progreso */}
      <div className="flex items-center justify-between mb-2">
        {steps.map((label, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;

          return (
            <div key={stepNumber} className="flex items-center flex-1">
              {/* Círculo del paso */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors
                    ${isCompleted ? 'bg-green-500 text-white' : isCurrent ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'}`}
                >
                  {isCompleted ? <Check className="w-4 h-4" /> : stepNumber}
                </div>
                <span className={`text-xs mt-1 text-center hidden sm:block max-w-[70px] leading-tight
                  ${isCurrent ? 'text-primary-600 font-semibold' : isCompleted ? 'text-green-600' : 'text-gray-400'}`}>
                  {label}
                </span>
              </div>

              {/* Línea conectora */}
              {index < totalSteps - 1 && (
                <div className={`h-0.5 flex-1 mx-1 sm:mx-2 transition-colors
                  ${stepNumber < currentStep ? 'bg-green-500' : 'bg-gray-200'}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Texto mobile */}
      <p className="text-center text-sm text-gray-500 sm:hidden mt-2">
        Paso {currentStep} de {totalSteps}: <strong className="text-gray-700">{steps[currentStep - 1]}</strong>
      </p>
    </div>
  );
}
