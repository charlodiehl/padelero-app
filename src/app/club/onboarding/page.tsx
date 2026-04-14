import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';

export const metadata = {
  title: 'Configurá tu club — Padelero',
  description: 'Completá la configuración de tu club de pádel en Padelero en menos de 10 minutos.',
};

export default function ClubOnboardingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-primary-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xs">P</span>
            </div>
            <span className="text-lg font-bold text-gray-900">Padelero</span>
          </div>
          <span className="text-sm text-gray-500">Configuración de club</span>
        </div>
      </header>

      {/* Contenido */}
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
          <OnboardingWizard />
        </div>
      </main>
    </div>
  );
}
