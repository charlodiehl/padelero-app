// /clubes/unirse/[codigo] — Landing page de invitación para clubes
export default async function ClubesUnirsePage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  const registerUrl = `/clubes/registro?ref=${codigo.toUpperCase()}`;

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-500 px-8 py-10 text-center text-white">
            <div className="text-5xl mb-4">🏟️</div>
            <h1 className="text-2xl font-bold mb-2">Sumá tu club a Padelero</h1>
            <p className="text-blue-100 text-sm">
              Gestioná reservas, canchas y pagos desde una sola plataforma
            </p>
          </div>

          <div className="px-8 py-6">
            {/* Beneficio */}
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 text-center mb-6">
              <p className="text-sm text-blue-700 font-medium mb-1">Beneficio especial por referido</p>
              <p className="text-2xl font-bold text-blue-800">1 mes gratis de suscripción</p>
              <p className="text-xs text-blue-500 mt-1">Al completar el onboarding de tu club</p>
            </div>

            {/* Beneficios generales */}
            <ul className="space-y-2 mb-6">
              {[
                'Sistema de reservas online 24/7',
                'Pagos integrados con MercadoPago',
                'Gestión de canchas y horarios',
                'Notificaciones automáticas a jugadores',
                'Reportes y métricas del club',
              ].map((b) => (
                <li key={b} className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="text-green-500 font-bold">✓</span> {b}
                </li>
              ))}
            </ul>

            <a
              href={registerUrl}
              className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center font-semibold py-4 px-6 rounded-2xl transition-colors text-lg"
            >
              Registrar mi club →
            </a>

            <p className="text-xs text-gray-400 text-center mt-4">
              Código de referido: <span className="font-mono font-bold tracking-widest text-gray-600">{codigo.toUpperCase()}</span>
            </p>
          </div>
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          ¿Sos jugador?{' '}
          <a href="/buscar" className="text-blue-600 font-medium hover:underline">
            Buscá canchas →
          </a>
        </p>
      </div>
    </main>
  );
}
