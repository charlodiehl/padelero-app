'use client';

import { Gift, X } from 'lucide-react';
import { useState } from 'react';

interface Props {
  userId?: string;
}

export function ReferidosBanner({ userId }: Props) {
  const [cerrado, setCerrado] = useState(false);

  if (cerrado) return null;

  return (
    <div className="bg-gradient-to-r from-green-600 to-emerald-500 text-white px-4 py-3">
      <div className="max-w-5xl mx-auto flex items-center gap-3">
        <Gift className="w-5 h-5 flex-shrink-0" />
        <p className="text-sm flex-1">
          <span className="font-semibold">Invitá a un amigo y ganá $500 de crédito</span>
          {' — '}
          <a
            href={userId ? `/perfil/referidos?userId=${userId}` : '/perfil/referidos'}
            className="underline hover:no-underline"
          >
            Ver mi link de referido →
          </a>
        </p>
        <button
          onClick={() => setCerrado(true)}
          className="text-white/70 hover:text-white flex-shrink-0"
          aria-label="Cerrar banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
