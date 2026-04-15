import { notFound } from 'next/navigation';

interface Props {
  params: Promise<{ codigo: string }>;
}

interface ReferralInfo {
  tipo: string;
  codigo: string;
  invitadoPor?: string;
  avatarUrl?: string | null;
  beneficio: string;
  recompensaReferidor?: string;
}

async function getReferralInfo(codigo: string): Promise<ReferralInfo | null> {
  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
    const res = await fetch(`${appUrl}/api/referrals/info?codigo=${codigo}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

// /unirse/[codigo] — Landing page de invitación de jugador
export default async function UnirsePage({ params }: Props) {
  const { codigo } = await params;
  const info = await getReferralInfo(codigo.toUpperCase());

  if (!info) {
    notFound();
  }

  const registerUrl = `/registro?ref=${codigo.toUpperCase()}`;

  return (
    <main className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        {/* Card principal */}
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
          {/* Header verde */}
          <div className="bg-gradient-to-r from-green-600 to-emerald-500 px-8 py-10 text-center text-white">
            <div className="text-5xl mb-4">🎾</div>
            <p className="text-green-100 text-sm mb-1">Te invita a jugar pádel</p>
            <h1 className="text-3xl font-bold">
              {info.invitadoPor ?? 'Un jugador'}
            </h1>
          </div>

          {/* Beneficio */}
          <div className="px-8 py-6">
            <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center mb-6">
              <p className="text-sm text-green-700 font-medium mb-1">Tu beneficio al registrarte</p>
              <p className="text-2xl font-bold text-green-800">{info.beneficio}</p>
            </div>

            {/* Cómo funciona */}
            <div className="space-y-3 mb-6">
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                <p className="text-sm text-gray-600">Registrate gratis en Padelero</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                <p className="text-sm text-gray-600">Buscá canchas de pádel cerca tuyo</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-7 h-7 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                <p className="text-sm text-gray-600">Hacé tu primera reserva y usá el descuento automáticamente</p>
              </div>
            </div>

            <a
              href={registerUrl}
              className="block w-full bg-green-600 hover:bg-green-700 text-white text-center font-semibold py-4 px-6 rounded-2xl transition-colors text-lg"
            >
              Registrarme gratis →
            </a>

            <p className="text-xs text-gray-400 text-center mt-4">
              Código: <span className="font-mono font-bold tracking-widest text-gray-600">{info.codigo}</span>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-gray-500 mt-6">
          ¿Ya tenés cuenta?{' '}
          <a href="/buscar" className="text-green-600 font-medium hover:underline">
            Buscá canchas →
          </a>
        </p>
      </div>
    </main>
  );
}
