import { Metadata } from 'next';
import { createServerClient } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Phone, Clock, Star, MessageCircle, Globe, Instagram, ChevronRight } from 'lucide-react';

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const supabase = createServerClient();
  const { data: club } = await supabase
    .from('clubes')
    .select('nombre, direccion, ciudad')
    .eq('slug', params.slug)
    .single();

  if (!club) return { title: 'Club no encontrado — Padelero' };

  const ciudad = club.ciudad ?? extractCiudad(club.direccion);
  return {
    title: `${club.nombre} — Club de Pádel en ${ciudad} | Padelero`,
    description: `Reservá canchas de pádel en ${club.nombre}. Ubicado en ${club.direccion}. Consultá disponibilidad y precios.`,
    openGraph: {
      title: `${club.nombre} — Padelero`,
      description: `Reservá en ${club.nombre}, ${ciudad}.`,
    },
  };
}

export default async function ClubPage({ params }: PageProps) {
  const supabase = createServerClient();

  const { data: club } = await supabase
    .from('clubes')
    .select(`
      id, nombre, slug, direccion, ciudad, barrio, lat, lng,
      telefono, email, logo_url, fotos, amenities,
      horario_apertura, horario_cierre, duracion_turno_minutos,
      dias_operacion, precio_base, rating_promedio, total_reviews,
      activo, plan, metodos_pago,
      canchas (id, nombre, tipo, superficie, precio_custom, activa)
    `)
    .eq('slug', params.slug)
    .single();

  if (!club || !club.activo) notFound();

  const canchasActivas = (club.canchas ?? []).filter((c: any) => c.activa);
  const ciudad = club.ciudad ?? extractCiudad(club.direccion);
  const diasNombres = getDiasNombres(club.dias_operacion ?? []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">P</span>
            </div>
            <span className="text-xl font-bold text-gray-900">Padelero</span>
          </Link>
          <Link href="/explorar" className="text-sm text-blue-600 hover:underline">
            ← Ver mapa
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <nav className="text-sm text-gray-500 mb-6 flex items-center gap-1">
          <Link href="/explorar" className="hover:text-blue-600">Explorar</Link>
          <ChevronRight className="w-3 h-3" />
          <Link href={`/explorar/${ciudad.toLowerCase().replace(/\s+/g, '-')}`} className="hover:text-blue-600">
            {ciudad}
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-gray-900">{club.nombre}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Club header */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-start gap-4">
                {club.logo_url ? (
                  <img
                    src={club.logo_url}
                    alt={club.nombre}
                    className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                    <span className="text-2xl font-bold text-blue-600">
                      {club.nombre.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold text-gray-900 mb-1">{club.nombre}</h1>
                  <div className="flex items-center gap-1.5 text-gray-600 text-sm mb-2">
                    <MapPin className="w-4 h-4 shrink-0 text-gray-400" />
                    <span>{club.direccion}</span>
                  </div>
                  {club.rating_promedio > 0 && (
                    <div className="flex items-center gap-1.5">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${i < Math.round(club.rating_promedio) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                        />
                      ))}
                      <span className="text-sm text-gray-600">
                        {club.rating_promedio.toFixed(1)} ({club.total_reviews} reseñas)
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Canchas */}
            {canchasActivas.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Canchas</h2>
                <div className="space-y-3">
                  {canchasActivas.map((cancha: any) => (
                    <div key={cancha.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="font-medium text-gray-900">{cancha.nombre}</p>
                        <p className="text-sm text-gray-500">
                          {cancha.tipo === 'techada' ? 'Cubierta' : 'Descubierta'}
                          {cancha.superficie ? ` · ${cancha.superficie}` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">
                          ${(cancha.precio_custom ?? club.precio_base).toLocaleString('es-AR')}
                        </p>
                        <p className="text-xs text-gray-500">por hora</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Amenities */}
            {club.amenities && Object.keys(club.amenities).length > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Servicios</h2>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(club.amenities as Record<string, boolean>)
                    .filter(([, v]) => v)
                    .map(([k]) => (
                      <span key={k} className="text-sm px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full">
                        {formatAmenity(k)}
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Reservar CTA */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-center mb-4">
                {club.precio_base > 0 && (
                  <>
                    <p className="text-sm text-gray-500">Desde</p>
                    <p className="text-3xl font-bold text-gray-900">
                      ${club.precio_base.toLocaleString('es-AR')}
                    </p>
                    <p className="text-sm text-gray-500">por hora</p>
                  </>
                )}
              </div>
              {club.telefono && (
                <a
                  href={`tel:${club.telefono}`}
                  className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-medium transition-colors mb-2"
                >
                  <Phone className="w-4 h-4" />
                  Llamar para reservar
                </a>
              )}
              <Link
                href={`/explorar?ciudad=${encodeURIComponent(ciudad)}`}
                className="flex items-center justify-center gap-2 w-full border border-gray-300 hover:bg-gray-50 text-gray-700 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                <MapPin className="w-4 h-4" />
                Ver en el mapa
              </Link>
            </div>

            {/* Info del club */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
              {(club.horario_apertura && club.horario_cierre) && (
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Horario</p>
                    <p className="text-sm text-gray-500">
                      {club.horario_apertura.slice(0, 5)} – {club.horario_cierre.slice(0, 5)}
                    </p>
                    {diasNombres && (
                      <p className="text-xs text-gray-400 mt-0.5">{diasNombres}</p>
                    )}
                  </div>
                </div>
              )}

              {club.metodos_pago?.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Medios de pago</p>
                  <div className="flex flex-wrap gap-1">
                    {(club.metodos_pago as string[]).map(mp => (
                      <span key={mp} className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {mp}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* JSON-LD structured data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'SportsActivityLocation',
              name: club.nombre,
              address: {
                '@type': 'PostalAddress',
                streetAddress: club.direccion,
                addressLocality: ciudad,
                addressCountry: 'AR',
              },
              telephone: club.telefono,
              ...(club.lat && club.lng ? {
                geo: {
                  '@type': 'GeoCoordinates',
                  latitude: club.lat,
                  longitude: club.lng,
                },
              } : {}),
              ...(club.rating_promedio > 0 ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: club.rating_promedio,
                  reviewCount: club.total_reviews,
                },
              } : {}),
            }),
          }}
        />
      </main>
    </div>
  );
}

function extractCiudad(direccion: string): string {
  if (!direccion) return 'Argentina';
  const parts = direccion.split(',').map(s => s.trim());
  return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
}

function getDiasNombres(dias: number[]): string {
  const nombres = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  if (!dias?.length) return '';
  if (dias.length === 7) return 'Todos los días';
  return dias.map(d => nombres[d]).filter(Boolean).join(', ');
}

function formatAmenity(key: string): string {
  const map: Record<string, string> = {
    parking: 'Estacionamiento',
    vestuarios: 'Vestuarios',
    duchas: 'Duchas',
    cafeteria: 'Cafetería',
    proshop: 'Pro Shop',
    wifi: 'WiFi',
    iluminacion: 'Iluminación',
    alquiler_paletas: 'Alquiler de paletas',
  };
  return map[key] ?? key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
}
