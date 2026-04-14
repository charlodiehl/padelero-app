import { redirect } from 'next/navigation';
import { createServerClient } from '@/lib/supabase';
import { AlertCircle, CheckCircle, Settings, Calendar, DollarSign, Users } from 'lucide-react';

interface ClubDashboardPageProps {
  params: { clubId: string };
}

export default async function ClubDashboardPage({ params }: ClubDashboardPageProps) {
  const supabase = createServerClient();
  const { clubId } = params;

  const { data: club, error } = await supabase
    .from('clubs')
    .select('*')
    .eq('id', clubId)
    .single();

  if (error || !club) {
    redirect('/buscar');
  }

  // Si el onboarding no está completo, redirigir al wizard con el club_id en storage
  if (!club.onboarding_completed) {
    // Redirigir al wizard — el club_id se puede pasar por query param
    redirect(`/club/onboarding?resume=${clubId}`);
  }

  const [courtsRes, pricingRes, hoursRes] = await Promise.all([
    supabase.from('club_courts').select('*').eq('club_id', clubId),
    supabase.from('club_pricing').select('*').eq('club_id', clubId).single(),
    supabase.from('club_hours').select('*').eq('club_id', clubId).eq('is_open', true).order('day_of_week'),
  ]);

  const courts = courtsRes.data || [];
  const pricing = pricingRes.data;
  const openDays = hoursRes.data || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {club.logo_url ? (
              <img src={club.logo_url} alt={club.name} className="w-9 h-9 rounded-lg object-cover" />
            ) : (
              <div className="w-9 h-9 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">{club.name.charAt(0)}</span>
              </div>
            )}
            <div>
              <h1 className="text-base font-bold text-gray-900">{club.name}</h1>
              <p className="text-xs text-gray-500">{club.city}, {club.province}</p>
            </div>
          </div>
          <a
            href={`/buscar`}
            className="text-sm text-primary-600 hover:underline"
          >
            Ver en Padelero
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Banner de bienvenida */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-6 h-6 text-primary-200" />
            <h2 className="text-xl font-bold">¡Bienvenido a tu panel, {club.name}!</h2>
          </div>
          <p className="text-primary-100 text-sm">Tu club está activo y listo para recibir reservas.</p>
        </div>

        {/* Stats rápidos */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Settings className="w-4 h-4 text-primary-500" />
              <span className="text-xs font-medium text-gray-500">Canchas</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{courts.length}</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Calendar className="w-4 h-4 text-green-500" />
              <span className="text-xs font-medium text-gray-500">Días abierto</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{openDays.length}</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="w-4 h-4 text-yellow-500" />
              <span className="text-xs font-medium text-gray-500">Precio/hora</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {pricing ? `$${pricing.price_per_hour.toLocaleString('es-AR')}` : '—'}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="w-4 h-4 text-purple-500" />
              <span className="text-xs font-medium text-gray-500">Reservas hoy</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">0</p>
          </div>
        </div>

        {/* Acciones rápidas */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Acciones rápidas</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button className="p-4 border border-gray-200 rounded-xl text-left hover:border-primary-300 hover:bg-primary-50 transition-colors">
              <Calendar className="w-5 h-5 text-primary-600 mb-2" />
              <p className="text-sm font-semibold text-gray-800">Ver agenda</p>
              <p className="text-xs text-gray-500 mt-0.5">Próximas reservas</p>
            </button>
            <button className="p-4 border border-gray-200 rounded-xl text-left hover:border-primary-300 hover:bg-primary-50 transition-colors">
              <Settings className="w-5 h-5 text-primary-600 mb-2" />
              <p className="text-sm font-semibold text-gray-800">Configurar canchas</p>
              <p className="text-xs text-gray-500 mt-0.5">{courts.length} canchas activas</p>
            </button>
            <button className="p-4 border border-gray-200 rounded-xl text-left hover:border-primary-300 hover:bg-primary-50 transition-colors">
              <DollarSign className="w-5 h-5 text-primary-600 mb-2" />
              <p className="text-sm font-semibold text-gray-800">Gestionar precios</p>
              <p className="text-xs text-gray-500 mt-0.5">Actualizá tarifas</p>
            </button>
          </div>
        </div>

        {/* Alerta si falta MercadoPago */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-yellow-800">Configurá MercadoPago para cobrar online</p>
            <p className="text-xs text-yellow-600 mt-1">
              Actualmente los pagos son en efectivo. Conectá MercadoPago desde{' '}
              <a href={`/club/${clubId}/configuracion`} className="underline font-medium">Configuración → Pagos</a>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
