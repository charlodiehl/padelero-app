import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const revalidate = 3600; // 1 hora

export async function GET() {
  const supabase = createServerClient();
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';

  // Obtener todos los clubs activos
  const { data: clubs } = await supabase
    .from('clubes')
    .select('slug, ciudad, direccion, updated_at')
    .eq('activo', true);

  // Ciudades únicas
  const ciudades = new Set<string>();
  (clubs ?? []).forEach(club => {
    const ciudad = club.ciudad ?? extractCiudad(club.direccion);
    if (ciudad) ciudades.add(ciudad);
  });

  interface SitemapPage {
    url: string;
    priority: string;
    changefreq: string;
    lastmod?: string;
  }

  const staticPages: SitemapPage[] = [
    { url: '/', priority: '1.0', changefreq: 'daily' },
    { url: '/explorar', priority: '0.9', changefreq: 'daily' },
    { url: '/buscar', priority: '0.8', changefreq: 'daily' },
  ];

  const cityPages: SitemapPage[] = Array.from(ciudades).map(ciudad => ({
    url: `/explorar/${ciudad.toLowerCase().replace(/\s+/g, '-')}`,
    priority: '0.7',
    changefreq: 'weekly',
  }));

  const clubPages: SitemapPage[] = (clubs ?? []).map(club => ({
    url: `/club/${club.slug}`,
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: club.updated_at ? new Date(club.updated_at).toISOString().split('T')[0] : undefined,
  }));

  const allPages = [...staticPages, ...cityPages, ...clubPages];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allPages
  .map(
    page => `  <url>
    <loc>${baseUrl}${page.url}</loc>
    ${page.lastmod ? `<lastmod>${page.lastmod}</lastmod>` : ''}
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

function extractCiudad(direccion: string): string {
  if (!direccion) return '';
  const parts = direccion.split(',').map(s => s.trim());
  return parts.length >= 2 ? parts[parts.length - 2] : '';
}
