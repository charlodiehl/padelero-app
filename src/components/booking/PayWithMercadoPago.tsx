'use client';

import { useState } from 'react';

interface PayWithMercadoPagoProps {
  reservaId: string;
  monto: number; // en ARS
  descripcion?: string;
}

export default function PayWithMercadoPago({
  reservaId,
  monto,
  descripcion,
}: PayWithMercadoPagoProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePagar() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/payments/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reservaId }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? 'Error al iniciar el pago');
        return;
      }

      // Redirigir al Checkout Pro de MercadoPago
      window.location.href = data.initPoint;
    } catch {
      setError('No se pudo conectar con el servidor. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {descripcion && (
        <p className="text-sm text-gray-600">{descripcion}</p>
      )}

      <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
        <span className="text-sm font-medium text-gray-700">Total a pagar</span>
        <span className="text-lg font-bold text-gray-900">
          ${monto.toLocaleString('es-AR')} ARS
        </span>
      </div>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        onClick={handlePagar}
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#009EE3] px-4 py-3 font-semibold text-white transition hover:bg-[#007ab8] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Redirigiendo a MercadoPago...
          </>
        ) : (
          <>
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" />
            </svg>
            Pagar con MercadoPago
          </>
        )}
      </button>

      <p className="text-center text-xs text-gray-400">
        Serás redirigido al sitio seguro de MercadoPago
      </p>
    </div>
  );
}
