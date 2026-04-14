import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import QRLandingClient from './QRLandingClient';

interface CanchaData {
  id: string;
  nombre: string;
  tipo: string;
  superficie: string;
  precio_custom: number;
  qr_slug: string;
  club: {
    id: string;
    nombre: string;
    direccion: string;
    ciudad: string;
    provincia: string;
    telefono?: string;
    email?: string;
    instagram?: string;
  };
}

async function getCancha(slug: string): Promise<CanchaData | null> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const res = await fetch(`${baseUrl}/api/canchas/${slug}`, {
    next: { revalidate: 300 },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const cancha = await getCancha(params.slug);
  if (!cancha) return { title: 'Cancha no encontrada — Padelero' };

  return {
    title: `${cancha.nombre} — ${cancha.club.nombre} | Padelero`,
    description: `Reservá ${cancha.nombre} en ${cancha.club.nombre}, ${cancha.club.ciudad}. Superficie ${cancha.superficie}, $${cancha.precio_custom.toLocaleString('es-AR')}/turno.`,
    openGraph: {
      title: `${cancha.nombre} — ${cancha.club.nombre}`,
      description: `Reservá ahora en Padelero.app`,
    },
  };
}

export default async function ReservarCanchaPage({
  params,
}: {
  params: { slug: string };
}) {
  const cancha = await getCancha(params.slug);
  if (!cancha) notFound();

  return <QRLandingClient cancha={cancha} />;
}
