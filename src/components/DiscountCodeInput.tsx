'use client';

import { useState, useEffect, useRef } from 'react';
import { Tag, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { ValidateCodeResponse } from '@/types/discount-codes';

interface DiscountCodeInputProps {
  clubId: string;
  usuarioId: string;
  canchaId: string;
  reservaArs: number;
  horaInicio: string; // "HH:MM"
  horaFin: string;
  diaSemana: number;  // 0-6
  onDiscountApplied: (descuentoArs: number, precioFinalArs: number) => void;
  onDiscountRemoved: () => void;
}

export function DiscountCodeInput({
  clubId,
  usuarioId,
  canchaId,
  reservaArs,
  horaInicio,
  horaFin,
  diaSemana,
  onDiscountApplied,
  onDiscountRemoved,
}: DiscountCodeInputProps) {
  const [codigo, setCodigo] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ValidateCodeResponse | null>(null);
  const [applied, setApplied] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  // Auto-validar cuando el código tiene >= 3 caracteres
  useEffect(() => {
    if (applied) return;
    clearTimeout(debounceRef.current);
    if (codigo.length < 3) {
      setResult(null);
      return;
    }
    debounceRef.current = setTimeout(() => validate(), 500);
    return () => clearTimeout(debounceRef.current);
  }, [codigo]); // eslint-disable-line react-hooks/exhaustive-deps

  async function validate() {
    if (!codigo.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/discount-codes/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          codigo: codigo.trim().toUpperCase(),
          club_id: clubId,
          usuario_id: usuarioId,
          cancha_id: canchaId,
          reserva_ars: reservaArs,
          hora_inicio: horaInicio,
          hora_fin: horaFin,
          dia_semana: diaSemana,
        }),
      });
      const data: ValidateCodeResponse = await res.json();
      setResult(data);
    } catch {
      setResult({ valido: false, descuento_ars: 0, precio_final_ars: reservaArs, mensaje: 'Error de conexión.' });
    } finally {
      setLoading(false);
    }
  }

  function handleApply() {
    if (!result?.valido) return;
    setApplied(true);
    onDiscountApplied(result.descuento_ars, result.precio_final_ars);
  }

  function handleRemove() {
    setApplied(false);
    setCodigo('');
    setResult(null);
    onDiscountRemoved();
  }

  if (applied && result?.valido) {
    return (
      <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-4 py-3">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <div>
            <span className="font-mono font-medium">{codigo.toUpperCase()}</span>
            <span className="text-sm ml-2">— descuento aplicado</span>
            <p className="text-xs text-green-600">Ahorrás ${result.descuento_ars.toLocaleString('es-AR')} · Pagás ${result.precio_final_ars.toLocaleString('es-AR')}</p>
          </div>
        </div>
        <button
          onClick={handleRemove}
          className="text-sm text-green-600 hover:text-green-800 font-medium underline"
        >
          Quitar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700">
        <Tag className="w-4 h-4" />
        ¿Tenés un código de descuento?
      </label>

      <div className="flex gap-2">
        <input
          type="text"
          value={codigo}
          onChange={e => setCodigo(e.target.value.toUpperCase())}
          placeholder="Ej: NUEVO50"
          maxLength={30}
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
        <button
          type="button"
          onClick={validate}
          disabled={loading || codigo.length < 1}
          className="px-4 py-2 bg-gray-100 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 disabled:opacity-50 transition-colors"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verificar'}
        </button>
      </div>

      {/* Feedback de validación */}
      {result && !loading && (
        result.valido ? (
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3">
            <div className="flex items-center gap-2 text-green-700 mb-1">
              <CheckCircle className="w-4 h-4" />
              <span className="font-medium text-sm">¡Código válido!</span>
            </div>
            <p className="text-sm text-green-700">
              Descuento: <strong>${result.descuento_ars.toLocaleString('es-AR')}</strong> · Total a pagar: <strong>${result.precio_final_ars.toLocaleString('es-AR')}</strong>
            </p>
            <button
              onClick={handleApply}
              className="mt-2 w-full py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
            >
              Aplicar descuento
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{result.mensaje ?? 'Código inválido.'}</span>
          </div>
        )
      )}
    </div>
  );
}
