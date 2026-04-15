// /jugadores/:id/logros — Sección "Logros" del perfil del jugador (F31)
import { BadgeGrid } from '@/components/badges';

interface LogrosPageProps {
  params: { id: string };
}

export default function LogrosPage({ params }: LogrosPageProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">P</span>
          </div>
          <h1 className="text-lg font-bold text-gray-900">Mis Logros</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <BadgeGrid playerId={params.id} />
      </main>
    </div>
  );
}
