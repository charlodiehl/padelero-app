import { Metadata } from 'next';
import { createServerClient } from '@/lib/supabase';
import Link from 'next/link';
import { MapPin, Star, Phone, MessageCircle } from 'lucide-react';

interface PageProps {
  params: { ciudad: string };
}

// Normaliza slug de ciudad → nombre legible (ej: "buenos-aires" → "Buenos Aires")
function slugToCiudad(slug: string): string {
  return slug
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const ciudad = slugToCiudad(decodeURIComponent(params.ciudad));
  return {
    title: `Clubes de Pádel en ${ciudad} — Padelero`,
    description: `Encontrá y reservá canchas de pádel en ${ciudad}. Los mejores clubes con disponibilidad en tiempo real.`,
    openGraph: {
      title: `Clubes de Pádel en ${ciudad} — Padelero`,
      description: `Todos los clubes de pádel de ${ciudad} con precios y disponibilidad.`,
    },
  };
}

export default async function CiudadPage({ params }: PageProps) {
  const ciudad = slugToCiudad(decodeURIComponent(params.ciudad));
  const supabase = createServerClient();

  // Buscar clubs en esa ciudad (por direccion o campo ciudad)
  const { data: clubs } = await supabase
    .from('clubes')
    .select('id, nombre, slug, direccion, ciudad, lat, lng, telefono, precio_base, rating_promedio, total_reviews, activo, canchas(id, activa)')
    .eq('activo', true)
    .or(`ciudad.ilike.%${ciudad}%,direccion.ilike.%${ciudad}%`);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">P</span>
            </div>
            <span className="text-xl font-bold text-gray-900">Padelero</span>
          </Link>
          <Link href="/explorar" className="text-sm text-blue-600 hover:underline">
            Ver mapa
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-gray-500 mb-6">
          <Link href="/explorar" className="hover:text-blue-600">Explorar</Link>
          <span className="mx-2">›</span>
          <span className="text-gray-900 font-medium">{ciudad}</span>
        </nav>

        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Clubes de Pádel en {ciudad}
        </h1>
        <p className="text-gray-600 mb-8">
          {clubs?.length ?? 0} club{(clubs?.length ?? 0) !== 1 ? 'es' : ''} encontrado{(clubs?.length ?? 0) !== 1 ? 's' : ''}
        </p>

        {clubs && clubs.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clubs.map((club: any) => {
              const canchasActivas = (club.canchas ?? []).filter((c: any) => c.activa).length;
              return (
                <Link
                  key={club.id}
                  href={`/club/${club.slug}`}
                  className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow block"
                >
                  <div className="flex justify-between items-start mb-2">
                    <h2 className="font-semibold text-gray-900 leading-tight">{club.nombre}</h2>
                    {club.rating_promedio > 0 && (
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                        <span className="text-sm font-medium">{club.rating_promedio.toFixed(1)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-gray-500 text-sm mb-3">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span className="line-clamp-1">{club.direccion}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    {club.precio_base > 0 && (
                      <span className="text-sm font-semibold">
                        ${club.precio_base.toLocaleString('es-AR')}/hora
                      </span>
                    )}
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      canchasActivas > 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {canchasActivas > 0 ? `${canchasActivas} cancha${canchasActivas > 1 ? 's' : ''}` : 'Sin canchas'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-500 mb-4">No encontramos clubes en {ciudad} todavía.</p>
            <Link href="/explorar" className="text-blue-600 hover:underline text-sm">
              Explorar todos los clubes →
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
