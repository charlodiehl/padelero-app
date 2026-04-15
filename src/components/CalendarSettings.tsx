'use client';

/**
 * CalendarSettings
 * Sección "Mi Calendario" en el perfil del jugador.
 * Muestra la URL del feed iCal, instrucciones y botón de regenerar token.
 *
 * PAD-188
 */

import { useState } from 'react';

interface CalendarSettingsProps {
  userId: string;
  initialToken: string;
}

export default function CalendarSettings({ userId, initialToken }: CalendarSettingsProps) {
  const [token, setToken] = useState(initialToken);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const feedUrl = `${window.location.origin}/api/calendar/${token}.ics`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(feedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerate = async () => {
    if (!confirm('¿Regenerar el token? El link anterior dejará de funcionar.')) return;
    setRegenerating(true);
    try {
      const res = await fetch('/api/users/me/calendar-token/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        const data = await res.json();
        setToken(data.calendar_token);
      }
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-1">Mi Calendario</h2>
      <p className="text-sm text-gray-500 mb-4">
        Suscribite a tus reservas desde Google Calendar, Apple Calendar o cualquier app compatible.
      </p>

      {/* URL del feed */}
      <div className="flex items-center gap-2 mb-4">
        <input
          readOnly
          value={feedUrl}
          className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-gray-700 font-mono truncate"
        />
        <button
          onClick={handleCopy}
          className="shrink-0 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          {copied ? '✓ Copiado' : 'Copiar'}
        </button>
      </div>

      {/* Instrucciones */}
      <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600 mb-4 space-y-2">
        <p className="font-medium text-gray-700">¿Cómo agregar a tu calendario?</p>
        <p>
          <strong>Google Calendar:</strong> Ajustes → Agregar calendario → Desde URL → pegar la URL de arriba.
        </p>
        <p>
          <strong>Apple Calendar:</strong> Archivo → Nueva suscripción de calendario → pegar la URL.
        </p>
        <p>
          <strong>Outlook:</strong> Agregar calendario → Desde Internet → pegar la URL.
        </p>
      </div>

      {/* Regenerar token */}
      <button
        onClick={handleRegenerate}
        disabled={regenerating}
        className="text-sm text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
      >
        {regenerating ? 'Regenerando...' : '🔄 Regenerar token (invalida el link anterior)'}
      </button>
    </section>
  );
}
