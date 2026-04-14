import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { geocodeAddress } from '@/lib/geocoding';

export const dynamic = 'force-dynamic';

// Endpoint para geocodificar un club y guardar lat/lng en la BD
// POST /api/clubs/geocode { clubId: string }
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const { clubId } = body;

  if (!clubId) {
    return NextResponse.json({ error: 'clubId requerido' }, { status: 400 });
  }

  const supabase = createServerClient();

  const { data: club, error } = await supabase
    .from('clubes')
    .select('id, nombre, direccion, lat, lng')
    .eq('id', clubId)
    .single();

  if (error || !club) {
    return NextResponse.json({ error: 'Club no encontrado' }, { status: 404 });
  }

  if (club.lat && club.lng) {
    return NextResponse.json({ message: 'Club ya tiene coordenadas', lat: club.lat, lng: club.lng });
  }

  const result = await geocodeAddress(club.direccion);
  if (!result) {
    return NextResponse.json({ error: 'No se pudo geocodificar la dirección' }, { status: 422 });
  }

  const { error: updateError } = await supabase
    .from('clubes')
    .update({ lat: result.lat, lng: result.lng })
    .eq('id', clubId);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ lat: result.lat, lng: result.lng, displayName: result.displayName });
}

// GET /api/clubs/geocode — Geocodifica todos los clubs sin coordenadas (batch)
export async function GET(request: NextRequest) {
  const supabase = createServerClient();

  const { data: clubs } = await supabase
    .from('clubes')
    .select('id, nombre, direccion')
    .is('lat', null)
    .eq('activo', true)
    .limit(10); // Procesar de a 10 para no sobrecargar Nominatim

  const results = [];
  for (const club of clubs ?? []) {
    // Nominatim requiere mínimo 1 segundo entre requests
    await new Promise(r => setTimeout(r, 1100));

    const geo = await geocodeAddress(club.direccion);
    if (geo) {
      await supabase
        .from('clubes')
        .update({ lat: geo.lat, lng: geo.lng })
        .eq('id', club.id);
      results.push({ id: club.id, nombre: club.nombre, lat: geo.lat, lng: geo.lng });
    }
  }

  return NextResponse.json({ geocodificados: results.length, detalle: results });
}
