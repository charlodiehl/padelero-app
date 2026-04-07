'use client';

/**
 * ShareButton — Copia la URL del perfil al portapapeles.
 * Feature: PAD-39
 */

import { useState } from 'react';
import { Share2, Check } from 'lucide-react';

interface Props {
  username: string;
}

export function ShareButton({ username }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = `${window.location.origin}/jugadores/${username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback para browsers sin clipboard API
      window.prompt('Copiá esta URL:', url);
    }
  }

  return (
    <button
      onClick={handleShare}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        copied
          ? 'bg-emerald-100 text-emerald-700'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      }`}
      title="Compartir perfil"
    >
      {copied ? (
        <>
          <Check className="w-4 h-4" />
          ¡Copiado!
        </>
      ) : (
        <>
          <Share2 className="w-4 h-4" />
          Compartir perfil
        </>
      )}
    </button>
  );
}
