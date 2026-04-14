import { redirect } from 'next/navigation';

interface Props {
  params: Promise<{ codigo: string }>;
}

// /r/[codigo] — Landing page de referido
// Guarda el código en cookie/session y redirige al registro o home
export default async function ReferralLandingPage({ params }: Props) {
  const { codigo } = await params;

  // El código se pasa como query param al registro para que lo pre-llene
  // En producción esto setea una cookie de referido que persiste hasta el registro
  redirect(`/buscar?ref=${codigo.toUpperCase()}`);
}
