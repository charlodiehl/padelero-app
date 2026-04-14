import { Metadata } from 'next';
import ExplorarClient from './ExplorarClient';

export const metadata: Metadata = {
  title: 'Explorar Clubes de Pádel — Padelero',
  description: 'Encontrá los mejores clubes de pádel cerca tuyo en Argentina. Mapa interactivo con disponibilidad en tiempo real.',
  openGraph: {
    title: 'Explorar Clubes de Pádel — Padelero',
    description: 'Mapa interactivo con todos los clubes de pádel de Argentina.',
    type: 'website',
  },
};

export default function ExplorarPage() {
  return <ExplorarClient />;
}
