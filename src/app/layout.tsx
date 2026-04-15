import type { Metadata } from 'next';
import './globals.css';
import { ReferidosBanner } from '@/components/ReferidosBanner';

export const metadata: Metadata = {
  title: 'Padelero - Encontrá tu club de pádel',
  description: 'Buscá y reservá canchas de pádel en los mejores clubs de Argentina',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-gray-50">
        <ReferidosBanner />
        {children}
      </body>
    </html>
  );
}
