'use client';

import { useState, useEffect } from 'react';
import { Gift } from 'lucide-react';

interface Props {
  userId: string;
  montoTotal: number;
  onCreditoAplicado: (montoAplicado: number) => void;
}

// Componente para mostrar y aplicar créditos disponibles en el checkout de reserva
export function CreditosCheckout({ userId, montoTotal, onCreditoAplicado }: Props) {
  const [saldo, setSaldo]       = useState<number>(0);
  const [aplicando, setAplicando] = useState(false);
  const [aplicado, setAplicado] = useState(false);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    fetch(`/api/users/me/credits?userId=${userId}`)
      .then(r => r.json())
      .then(d => setSaldo(d.saldo_ars ?? 0))
      .catch(() => null)
      .finally(() => setCargando(false));
  }, [userId]);

  if (cargando || saldo <= 0) return null;

  const creditoAUsar = Math.min(saldo, montoTotal);

  const handleAplicar = async () => {
    setAplicando(true);
    onCreditoAplicado(creditoAUsar);
    setAplicado(true);
    setAplicando(false);
  };

  const handleQuitar = () => {
    onCreditoAplicado(0);
    setAplicado(false);
  };

  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-4">
      <div className="flex items-center gap-3">
        <Gift className="w-5 h-5 text-green-600 flex-shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-medium text-green-800">
            Tenés <span className="font-bold">${saldo} ARS</span> de crédito disponible
          </p>
          {aplicado ? (
            <p className="text-xs text-green-600">
              ✓ Se aplicarán <strong>${creditoAUsar} ARS</strong> de crédito en esta reserva
            </p>
          ) : (
            <p className="text-xs text-green-600">
              Podés aplicar hasta ${creditoAUsar} ARS en esta reserva
            </p>
          )}
        </div>
        {aplicado ? (
          <button
            onClick={handleQuitar}
            className="text-xs text-red-500 hover:text-red-700 font-medium"
          >
            Quitar
          </button>
        ) : (
          <button
            onClick={handleAplicar}
            disabled={aplicando}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {aplicando ? '...' : 'Usar crédito'}
          </button>
        )}
      </div>
    </div>
  );
}
