// Utilidades de geocodificación usando OpenStreetMap Nominatim (gratuito, sin API key)

export interface GeocodingResult {
  lat: number;
  lng: number;
  displayName: string;
}

export async function geocodeAddress(address: string): Promise<GeocodingResult | null> {
  try {
    const encoded = encodeURIComponent(`${address}, Argentina`);
    const url = `https://nominatim.openstreetmap.org/search?q=${encoded}&format=json&limit=1&countrycodes=ar`;

    const res = await fetch(url, {
      headers: { 'User-Agent': 'Padelero.app/1.0 (hola@padelero.app)' },
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (!data.length) return null;

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      displayName: data[0].display_name,
    };
  } catch {
    return null;
  }
}

// Fórmula Haversine: distancia en km entre dos puntos geográficos
export function haversineDistanceKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371; // Radio de la Tierra en km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

// Mapa de ciudades argentinas conocidas → coordenadas aproximadas
// Usado como fallback cuando un club no tiene lat/lng geocodificado
export const CIUDADES_COORDS: Record<string, { lat: number; lng: number }> = {
  'Buenos Aires': { lat: -34.6037, lng: -58.3816 },
  'CABA': { lat: -34.6037, lng: -58.3816 },
  'Córdoba': { lat: -31.4201, lng: -64.1888 },
  'Rosario': { lat: -32.9468, lng: -60.6393 },
  'Mendoza': { lat: -32.8908, lng: -68.8272 },
  'La Plata': { lat: -34.9215, lng: -57.9545 },
  'Mar del Plata': { lat: -38.0055, lng: -57.5426 },
  'San Miguel de Tucumán': { lat: -26.8083, lng: -65.2176 },
  'Salta': { lat: -24.7821, lng: -65.4232 },
  'Santa Fe': { lat: -31.6333, lng: -60.7000 },
  'Rafaela': { lat: -31.2500, lng: -61.4833 },
  'Neuquén': { lat: -38.9516, lng: -68.0591 },
  'Palermo': { lat: -34.5836, lng: -58.4267 },
  'San Isidro': { lat: -34.4726, lng: -58.5272 },
  'Vicente López': { lat: -34.5264, lng: -58.4811 },
  'Caballito': { lat: -34.6195, lng: -58.4378 },
};

export function getCoordsForCity(city: string): { lat: number; lng: number } | null {
  // Busca coincidencia exacta primero
  if (CIUDADES_COORDS[city]) return CIUDADES_COORDS[city];

  // Busca coincidencia parcial
  const key = Object.keys(CIUDADES_COORDS).find(k =>
    city.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(city.toLowerCase())
  );
  return key ? CIUDADES_COORDS[key] : null;
}
