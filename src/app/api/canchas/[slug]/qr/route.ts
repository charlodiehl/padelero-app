import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { supabaseAdmin } from '@/lib/supabase';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://padelero.app';

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { slug } = params;

  const { data: cancha, error } = await supabaseAdmin
    .from('canchas')
    .select('id, qr_slug, nombre')
    .eq('qr_slug', slug)
    .single();

  if (error || !cancha) {
    return NextResponse.json({ error: 'Cancha no encontrada' }, { status: 404 });
  }

  const url = `${APP_URL}/reservar/cancha/${slug}`;

  // Leer formato desde query param: ?format=svg (default png)
  const format = _req.nextUrl.searchParams.get('format');

  if (format === 'svg') {
    const svg = await QRCode.toString(url, {
      type: 'svg',
      width: 300,
      margin: 2,
      color: { dark: '#1a1a2e', light: '#ffffff' },
    });
    return new NextResponse(svg, {
      headers: {
        'Content-Type': 'image/svg+xml',
        'Content-Disposition': `attachment; filename="qr-${slug}.svg"`,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  }

  const buffer = await QRCode.toBuffer(url, {
    type: 'png',
    width: 400,
    margin: 2,
    color: { dark: '#1a1a2e', light: '#ffffff' },
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="qr-${slug}.png"`,
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
