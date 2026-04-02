import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';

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
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
