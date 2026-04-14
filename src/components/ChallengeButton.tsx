'use client';

import { useState } from 'react';
import { Swords, CheckCircle } from 'lucide-react';

interface ChallengeButtonProps {
  challengerId: string;      // user_id del jugador logueado
  challengedId: string;      // user_id del jugador a desafiar
  challengedName: string;
  clubId?: string;
  className?: string;
}

/**
 * Botón "Desafiar" para el perfil de jugador (Feature 5).
 * Muestra un mini-form inline para elegir fecha/hora y enviar el desafío.
 */
export function ChallengeButton({
  challengerId,
  challengedId,
  challengedName,
  clubId,
  className = '',
}: ChallengeButtonProps) {
  const [showForm, setShowForm] = useState(false);
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('10:00');
  const [mensaje, setMensaje] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fecha) { setError('Elegí una fecha'); return; }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/challenges/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challenger_id: challengerId,
          challenged_id: challengedId,
          fecha_propuesta: fecha,
          hora_propuesta: hora,
          mensaje: mensaje || undefined,
          club_id: clubId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Error enviando desafío');
        return;
      }
      setSent(true);
      setTimeout(() => { setSent(false); setShowForm(false); setFecha(''); setMensaje(''); }, 3000);
    } catch {
      setError('Error de red');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className={`flex items-center gap-2 text-green-600 font-medium text-sm ${className}`}>
        <CheckCircle className="w-4 h-4" />
        ¡Desafío enviado a {challengedName}!
      </div>
    );
  }

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className={`flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors ${className}`}
      >
        <Swords className="w-4 h-4" />
        Desafiar a {challengedName}
      </button>
    );
  }

  return (
    <div className="border border-primary-200 bg-primary-50 rounded-xl p-4 w-full max-w-sm">
      <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
        <Swords className="w-4 h-4 text-primary-600" />
        Desafiar a {challengedName}
      </h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Fecha *</label>
            <input
              type="date"
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
              className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Hora *</label>
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Mensaje (opcional)</label>
          <input
            type="text"
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            placeholder="¿Una revancha?"
            className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        {error && <p className="text-red-600 text-xs">{error}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => { setShowForm(false); setError(null); }}
            className="flex-1 border border-gray-300 text-gray-700 px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 bg-primary-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-primary-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Enviando...' : 'Enviar'}
          </button>
        </div>
      </form>
    </div>
  );
}
