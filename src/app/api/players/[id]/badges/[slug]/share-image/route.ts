// GET /api/players/:id/badges/:slug/share-image
// Genera imagen SVG 1080x1080 del badge para compartir en Stories.
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

const RAREZA_BG: Record<string, string> = {
  common:    '#f3f4f6',
  rare:      '#eff6ff',
  epic:      '#f5f3ff',
  legendary: '#fefce8',
};

const RAREZA_ACCENT: Record<string, string> = {
  common:    '#6b7280',
  rare:      '#3b82f6',
  epic:      '#8b5cf6',
  legendary: '#f59e0b',
};

const RAREZA_LABEL: Record<string, string> = {
  common:    'COMÚN',
  rare:      'RARO',
  epic:      'ÉPICO',
  legendary: 'LEGENDARIO',
};

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string; slug: string } }
) {
  const { id, slug } = params;
  const supabase = getSupabaseAdmin();

  // Obtener badge
  const { data: badge, error: badgeError } = await supabase
    .from('badge_definitions')
    .select('*')
    .eq('slug', slug)
    .single();

  if (badgeError || !badge) {
    return NextResponse.json({ error: 'Badge no encontrado' }, { status: 404 });
  }

  // Verificar que el jugador ganó el badge
  const { data: earned } = await supabase
    .from('player_badges')
    .select('earned_at')
    .eq('jugador_id', id)
    .eq('badge_id', badge.id)
    .single();

  if (!earned) {
    return NextResponse.json({ error: 'Badge no ganado por este jugador' }, { status: 403 });
  }

  // Obtener nombre del jugador
  const { data: player } = await supabase
    .from('users')
    .select('nombre, apellido')
    .eq('id', id)
    .single();

  const playerName = player
    ? `${player.nombre ?? ''} ${player.apellido ?? ''}`.trim()
    : 'Jugador';

  const bg = RAREZA_BG[badge.rareza] ?? '#f3f4f6';
  const accent = RAREZA_ACCENT[badge.rareza] ?? '#6b7280';
  const rarezaLabel = RAREZA_LABEL[badge.rareza] ?? badge.rareza.toUpperCase();
  const earnedDate = new Date(earned.earned_at).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:${bg};stop-opacity:1" />
      <stop offset="100%" style="stop-color:white;stop-opacity:1" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="1080" height="1080" fill="url(#bg)" rx="0"/>

  <!-- Top accent bar -->
  <rect width="1080" height="12" fill="${accent}"/>

  <!-- Padelero branding -->
  <text x="540" y="100" text-anchor="middle" font-family="system-ui, sans-serif"
        font-size="36" font-weight="700" fill="${accent}" opacity="0.8">PADELERO.APP</text>

  <!-- Badge emoji -->
  <text x="540" y="460" text-anchor="middle" font-size="240">${badge.icono_emoji}</text>

  <!-- Badge name -->
  <text x="540" y="580" text-anchor="middle" font-family="system-ui, sans-serif"
        font-size="72" font-weight="800" fill="#111827">${badge.nombre}</text>

  <!-- Rareza pill -->
  <rect x="390" y="605" width="300" height="56" rx="28" fill="${accent}"/>
  <text x="540" y="643" text-anchor="middle" font-family="system-ui, sans-serif"
        font-size="28" font-weight="700" fill="white" letter-spacing="3">${rarezaLabel}</text>

  <!-- Description -->
  <text x="540" y="730" text-anchor="middle" font-family="system-ui, sans-serif"
        font-size="38" fill="#4b5563">${badge.descripcion}</text>

  <!-- Divider -->
  <line x1="200" y1="800" x2="880" y2="800" stroke="${accent}" stroke-width="2" opacity="0.3"/>

  <!-- Player name -->
  <text x="540" y="870" text-anchor="middle" font-family="system-ui, sans-serif"
        font-size="48" font-weight="700" fill="#111827">${playerName}</text>

  <!-- Earned date -->
  <text x="540" y="930" text-anchor="middle" font-family="system-ui, sans-serif"
        font-size="30" fill="#9ca3af">Logrado el ${earnedDate}</text>

  <!-- Bottom accent -->
  <rect y="1068" width="1080" height="12" fill="${accent}"/>
</svg>`;

  return new NextResponse(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
