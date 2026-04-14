import { ReferidosSection } from '@/components/ReferidosSection';

// Demo: en producción el userId viene del contexto de sesión (NextAuth/Supabase Auth)
// Por ahora acepta ?userId= como query param para pruebas
export default async function ReferidosPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>;
}) {
  const params = await searchParams;
  const userId = params.userId;

  if (!userId) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">
            Necesitás estar logueado para ver tu sección de referidos.
          </p>
          <a href="/buscar" className="text-green-600 font-medium hover:underline">
            Volver al inicio
          </a>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <a href="/buscar" className="text-sm text-gray-500 hover:text-gray-700">
            ← Volver
          </a>
          <h1 className="text-2xl font-bold text-gray-900 mt-2">Invitá amigos</h1>
          <p className="text-gray-500 text-sm">Compartí tu link y los dos ganan crédito</p>
        </div>

        <ReferidosSection userId={userId} />
      </div>
    </main>
  );
}
