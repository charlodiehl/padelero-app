// PAD-200: Página de importación masiva de jugadores para club admins

import ImportWizard from '@/components/import/ImportWizard'

interface PageProps {
  params: { id: string }
}

export default function ImportarJugadoresPage({ params }: PageProps) {
  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <a
            href={`/clubs/${params.id}`}
            className="text-sm text-gray-500 hover:text-gray-700 mb-2 inline-block"
          >
            ← Volver al dashboard
          </a>
          <h1 className="text-2xl font-bold text-gray-900">Importar jugadores</h1>
          <p className="text-gray-500 mt-1">
            Importá la base de miembros de tu club desde un archivo CSV.
            En menos de 2 minutos tenés todos tus jugadores en Padelero.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <ImportWizard clubId={params.id} />
        </div>
      </div>
    </main>
  )
}
