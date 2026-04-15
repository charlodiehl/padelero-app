import type { Metadata } from 'next';
import './globals.css';
import InstallBanner from '@/components/InstallBanner';

export const metadata: Metadata = {
  title: 'Padelero - Encontrá tu club de pádel',
  description: 'Buscá y reservá canchas de pádel en los mejores clubs de Argentina',
  manifest: '/manifest.json',
  themeColor: '#FFD700',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Padelero',
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <head>
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className="min-h-screen bg-gray-50">
        <InstallBanner />
        {children}
      </body>
    </html>
  );
}
