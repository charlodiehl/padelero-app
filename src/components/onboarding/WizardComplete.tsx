'use client';

import { CheckCircle, ExternalLink, Share2 } from 'lucide-react';

interface WizardCompleteProps {
  clubId: string;
  clubName: string;
}

export function WizardComplete({ clubId, clubName }: WizardCompleteProps) {
  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/club/${clubId}`;

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      alert('¡Link copiado al portapapeles!');
    } catch {
      alert(shareUrl);
    }
  }

  return (
    <div className="text-center space-y-6 py-4">
      {/* Icono de éxito */}
      <div className="flex justify-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
          <CheckCircle className="w-12 h-12 text-green-500" />
        </div>
      </div>

      {/* Mensaje */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">¡Tu club está listo!</h2>
        <p className="text-gray-500 mt-2">
          <strong className="text-gray-700">{clubName}</strong> ya está configurado en Padelero.
          Tus canchas y horarios están listos para recibir reservas.
        </p>
      </div>

      {/* Confetti visual (simple) */}
      <div className="text-4xl space-x-2">
        <span>🎾</span>
        <span>🏆</span>
        <span>🎉</span>
      </div>

      {/* Próximos pasos */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-left space-y-3">
        <p className="text-sm font-semibold text-gray-700">¿Qué sigue?</p>
        <ul className="space-y-2 text-sm text-gray-600">
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
            Compartí el link de reservas con tus jugadores
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
            Cargá fotos de tus canchas desde el panel
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-primary-100 text-primary-600 flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
            Configurá membresías para fidelizar a tus socios
          </li>
        </ul>
      </div>

      {/* Acciones */}
      <div className="flex flex-col sm:flex-row gap-3">
        <a
          href={`/club/${clubId}/dashboard`}
          className="flex-1 py-3 bg-primary-600 text-white rounded-lg font-semibold text-sm hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
        >
          <ExternalLink className="w-4 h-4" />
          Ver mi club
        </a>
        <button
          onClick={copyShareLink}
          className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold text-sm hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
        >
          <Share2 className="w-4 h-4" />
          Compartir link de reservas
        </button>
      </div>
    </div>
  );
}
