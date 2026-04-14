import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { haversineDistanceKm, getCoordsForCity } from '@/lib/geocoding';

export const dynamic = 'force-dynamic';

export interface ClubMapItem {
  id: string;
  nombre: string;
  slug: string;
  direccion: string;
  ciudad: string | null;
  barrio: string | null;
  lat: number | null;
  lng: number | null;
  telefono: string | null;
  logo_url: string | null;
  precio_base: number;
  rating_promedio: number;
  total_reviews: number;
  total_canchas: number;
  canchas_disponibles_hoy: number;
  distancia_km?: number;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');
  const radioParam = searchParams.get('radio') ?? '30';
  const ciudadParam = searchParams.get('ciudad');
  const disponibleHoy = searchParams.get('disponible_hoy') === 'true';
  const precioMax = searchParams.get('precio_max') ? Number(searchParams.get('precio_max')) : null;
  const tipo = searchParams.get('tipo'); // indoor | outdoor

  const supabase = createServerClient();

  // Obtener clubs con datos de disponibilidad
  let query = supabase
    .from('clubes')
    .select(`
      id, nombre, slug, direccion, ciudad, barrio, lat, lng,
      telefono, logo_url, precio_base, rating_promedio, total_reviews, activo,
      canchas (id, tipo, activa)
    `)
    .eq('activo', true);

  // Filtro por precio máximo
  if (precioMax) {
    query = query.lte('precio_base', precioMax);
  }

  const { data: clubs, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let results = (clubs ?? []).map((club: any) => {
    const canchasActivas = (club.canchas ?? []).filter((c: any) => c.activa);
    const resultado: ClubMapItem = {
      id: club.id,
      nombre: club.nombre,
      slug: club.slug,
      direccion: club.direccion,
      ciudad: club.ciudad ?? extractCiudadFromDireccion(club.direccion),
      barrio: club.barrio,
      lat: club.lat,
      lng: club.lng,
      telefono: club.telefono,
      logo_url: club.logo_url,
      precio_base: club.precio_base,
      rating_promedio: club.rating_promedio,
      total_reviews: club.total_reviews,
      total_canchas: canchasActivas.length,
      canchas_disponibles_hoy: canchasActivas.length, // simplificado sin join de reservas
    };
    return resultado;
  });

  // Filtro por tipo de cancha
  if (tipo) {
    // Requerimos que al menos una cancha sea del tipo solicitado
    results = results.filter((club: ClubMapItem) => {
      const c = (clubs as any[]).find(x => x.id === club.id);
      return c?.canchas?.some((ca: any) => ca.activa && ca.tipo === (tipo === 'indoor' ? 'techada' : 'descubierta'));
    });
  }

  // Filtro geográfico: por radio o por ciudad
  if (latParam && lngParam) {
    const lat = parseFloat(latParam);
    const lng = parseFloat(lngParam);
    const radio = parseFloat(radioParam);

    results = results
      .map((club: ClubMapItem) => {
        if (club.lat && club.lng) {
          const dist = haversineDistanceKm(lat, lng, club.lat, club.lng);
          return { ...club, distancia_km: dist };
        }
        // Si no tiene coordenadas, intenta geocodificar la ciudad
        const cityCoords = getCoordsForCity(club.ciudad ?? '');
        if (cityCoords) {
          const dist = haversineDistanceKm(lat, lng, cityCoords.lat, cityCoords.lng);
          return { ...club, lat: cityCoords.lat, lng: cityCoords.lng, distancia_km: dist };
        }
        return { ...club, distancia_km: 9999 };
      })
      .filter((c: ClubMapItem & { distancia_km?: number }) => (c.distancia_km ?? 9999) <= radio)
      .sort((a: any, b: any) => (a.distancia_km ?? 0) - (b.distancia_km ?? 0));
  } else if (ciudadParam) {
    // Filtro por ciudad: búsqueda flexible
    const ciudadLower = ciudadParam.toLowerCase();
    results = results.filter((club: ClubMapItem) => {
      const ciudad = (club.ciudad ?? '').toLowerCase();
      const direccion = (club.direccion ?? '').toLowerCase();
      return ciudad.includes(ciudadLower) || direccion.includes(ciudadLower);
    });

    // Si la ciudad tiene coordenadas conocidas, agregar al resultado
    const cityCoords = getCoordsForCity(ciudadParam);
    if (cityCoords) {
      results = results.map((club: ClubMapItem) => ({
        ...club,
        lat: club.lat ?? cityCoords.lat,
        lng: club.lng ?? cityCoords.lng,
      }));
    }
  } else {
    // Sin filtro geográfico — llenar lat/lng con coordenadas aproximadas de la ciudad
    results = results.map((club: ClubMapItem) => {
      if (club.lat && club.lng) return club;
      const cityCoords = getCoordsForCity(club.ciudad ?? extractCiudadFromDireccion(club.direccion));
      if (cityCoords) {
        return { ...club, lat: cityCoords.lat, lng: cityCoords.lng };
      }
      return club;
    });
  }

  // Filtro disponible hoy (simplificado: si tiene al menos una cancha activa)
  if (disponibleHoy) {
    results = results.filter((c: ClubMapItem) => c.canchas_disponibles_hoy > 0);
  }

  return NextResponse.json({ clubs: results, total: results.length });
}

// Extrae la ciudad del campo direccion (formato: "Calle 123, Ciudad, Provincia")
function extractCiudadFromDireccion(direccion: string): string {
  if (!direccion) return '';
  const parts = direccion.split(',').map(s => s.trim());
  // La ciudad suele ser la segunda o tercera parte
  return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
}
