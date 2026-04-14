'use client';

import { useEffect } from 'react';
import { MapPin, Clock, Zap } from 'lucide-react';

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
    instagram?: string;
  };
}

const SUPERFICIE_LABEL: Record<string, string> = {
  blindex: 'Blindex',
  cesped: 'Césped',
  cemento: 'Cemento',
  cristal: 'Cristal',
};

const TIPO_LABEL: Record<string, string> = {
  techada: 'Techada',
  descubierta: 'Descubierta',
};

export default function QRLandingClient({ cancha }: { cancha: CanchaData }) {
  // Registrar el scan al cargar la página
  useEffect(() => {
    fetch('/api/qr-scans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cancha_id: cancha.id, club_id: cancha.club.id }),
    }).catch(() => {/* silencioso — el scan es best-effort */});
  }, [cancha.id, cancha.club.id]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">P</span>
          </div>
          <span className="text-xl font-bold text-gray-900">Padelero</span>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-8 space-y-6">
        {/* Club info */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <p className="text-sm font-medium text-emerald-600 uppercase tracking-wide mb-1">
            {cancha.club.nombre}
          </p>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">{cancha.nombre}</h1>

          <div className="flex items-start gap-2 text-gray-500 text-sm">
            <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              {cancha.club.direccion}, {cancha.club.ciudad}, {cancha.club.provincia}
            </span>
          </div>
        </div>

        {/* Cancha details */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Detalles de la cancha</h2>
          <div className="grid grid-cols-2 gap-4">
            <Pill label="Tipo" value={TIPO_LABEL[cancha.tipo] ?? cancha.tipo} />
            <Pill label="Superficie" value={SUPERFICIE_LABEL[cancha.superficie] ?? cancha.superficie} />
            <Pill
              label="Precio por turno"
              value={`$${cancha.precio_custom.toLocaleString('es-AR')}`}
              highlight
            />
          </div>
        </div>

        {/* Availability / CTA */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-600" />
            Reservar esta cancha
          </h2>
          <p className="text-sm text-gray-500">
            Usá Padelero para ver disponibilidad en tiempo real y reservar en segundos.
          </p>

          <a
            href="/registro"
            className="flex items-center justify-center gap-2 w-full py-3 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-colors"
          >
            <Zap className="w-4 h-4" />
            Registrate gratis y reservá ahora
          </a>

          <a
            href="/login"
            className="flex items-center justify-center w-full py-3 px-6 border border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors text-sm"
          >
            Ya tengo cuenta — Iniciar sesión
          </a>
        </div>

        {/* Footer note */}
        <p className="text-center text-xs text-gray-400 pb-8">
          Padelero.app · Reservas de pádel en Argentina
        </p>
      </main>
    </div>
  );
}

function Pill({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className={`rounded-xl p-3 ${highlight ? 'bg-emerald-50' : 'bg-gray-50'}`}>
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <p className={`font-semibold text-sm ${highlight ? 'text-emerald-700' : 'text-gray-800'}`}>
        {value}
      </p>
    </div>
  );
}
