'use client';

import { useState, useEffect } from 'react';
import { Swords, Send, Inbox, CheckCircle, XCircle, Clock, Trophy, Plus } from 'lucide-react';

interface ChallengeUser {
  id: string;
  nombre: string;
}

interface ChallengeResult {
  id: string;
  ganador_id: string;
  perdedor_id: string;
  score: string | null;
  elo_delta_ganador: number;
  elo_delta_perdedor: number;
}

interface Challenge {
  id: string;
  challenger_id: string;
  challenged_id: string;
  fecha_propuesta: string;
  hora_propuesta: string;
  mensaje: string | null;
  estado: 'pending' | 'accepted' | 'rejected' | 'expired' | 'played';
  expira_at: string;
  created_at: string;
  challenger: ChallengeUser;
  challenged: ChallengeUser;
  resultado: ChallengeResult | null;
}

const ESTADO_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  accepted: 'Aceptado',
  rejected: 'Rechazado',
  expired: 'Expirado',
  played: 'Jugado',
};

const ESTADO_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  accepted: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  expired: 'bg-gray-100 text-gray-600',
  played: 'bg-blue-100 text-blue-800',
};

// Mockup: en producción esto vendría de Supabase Auth
const MOCK_USER_ID = 'mock-user-id';

export default function DesafiosPage() {
  const [tab, setTab] = useState<'recibidos' | 'enviados'>('recibidos');
  const [challenges, setChallenges] = useState<{ enviados: Challenge[]; recibidos: Challenge[] }>({
    enviados: [],
    recibidos: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Form para nuevo desafío
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    challenged_id: '',
    fecha_propuesta: '',
    hora_propuesta: '10:00',
    mensaje: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState(false);

  useEffect(() => {
    fetchChallenges();
  }, []);

  async function fetchChallenges() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/challenges/my?user_id=${MOCK_USER_ID}`);
      if (!res.ok) throw new Error('Error cargando desafíos');
      const data = await res.json();
      setChallenges(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }

  async function handleAccept(challengeId: string) {
    setActionLoading(challengeId);
    try {
      const res = await fetch(`/api/challenges/${challengeId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenged_id: MOCK_USER_ID }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? 'Error aceptando desafío');
        return;
      }
      await fetchChallenges();
    } finally {
      setActionLoading(null);
    }
  }

  async function handleReject(challengeId: string) {
    setActionLoading(challengeId);
    try {
      const res = await fetch(`/api/challenges/${challengeId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challenged_id: MOCK_USER_ID }),
      });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? 'Error rechazando desafío');
        return;
      }
      await fetchChallenges();
    } finally {
      setActionLoading(null);
    }
  }

  async function handleSendChallenge(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!form.challenged_id || !form.fecha_propuesta) {
      setFormError('Completá todos los campos obligatorios');
      return;
    }
    try {
      const res = await fetch('/api/challenges/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challenger_id: MOCK_USER_ID,
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? 'Error enviando desafío');
        return;
      }
      setFormSuccess(true);
      setForm({ challenged_id: '', fecha_propuesta: '', hora_propuesta: '10:00', mensaje: '' });
      await fetchChallenges();
      setTimeout(() => { setFormSuccess(false); setShowForm(false); }, 2000);
    } catch {
      setFormError('Error de red');
    }
  }

  const currentList = challenges[tab];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Swords className="w-6 h-6 text-primary-600" />
            <span className="text-xl font-bold text-gray-900">Mis Desafíos</span>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Nuevo desafío
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
          <button
            onClick={() => setTab('recibidos')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === 'recibidos' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Inbox className="w-4 h-4" />
            Recibidos
            {challenges.recibidos.filter((c) => c.estado === 'pending').length > 0 && (
              <span className="bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {challenges.recibidos.filter((c) => c.estado === 'pending').length}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('enviados')}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              tab === 'enviados' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Send className="w-4 h-4" />
            Enviados
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">Cargando desafíos...</div>
        ) : error ? (
          <div className="text-center py-12 text-red-500">{error}</div>
        ) : currentList.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <Swords className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No hay desafíos {tab === 'recibidos' ? 'recibidos' : 'enviados'}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {currentList.map((challenge) => (
              <ChallengeCard
                key={challenge.id}
                challenge={challenge}
                currentUserId={MOCK_USER_ID}
                tab={tab}
                actionLoading={actionLoading}
                onAccept={handleAccept}
                onReject={handleReject}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal nuevo desafío */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-md shadow-xl">
            <div className="p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Enviar desafío</h2>
              <form onSubmit={handleSendChallenge} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    ID del jugador a desafiar *
                  </label>
                  <input
                    type="text"
                    value={form.challenged_id}
                    onChange={(e) => setForm((f) => ({ ...f, challenged_id: e.target.value }))}
                    placeholder="UUID del jugador"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Fecha *</label>
                    <input
                      type="date"
                      value={form.fecha_propuesta}
                      onChange={(e) => setForm((f) => ({ ...f, fecha_propuesta: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hora *</label>
                    <input
                      type="time"
                      value={form.hora_propuesta}
                      onChange={(e) => setForm((f) => ({ ...f, hora_propuesta: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mensaje (opcional)
                  </label>
                  <textarea
                    value={form.mensaje}
                    onChange={(e) => setForm((f) => ({ ...f, mensaje: e.target.value }))}
                    placeholder="¿Una revancha?"
                    rows={2}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 resize-none"
                  />
                </div>
                {formError && <p className="text-red-600 text-sm">{formError}</p>}
                {formSuccess && <p className="text-green-600 text-sm">¡Desafío enviado!</p>}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setFormError(null); }}
                    className="flex-1 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
                  >
                    Enviar desafío
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChallengeCard({
  challenge,
  currentUserId,
  tab,
  actionLoading,
  onAccept,
  onReject,
}: {
  challenge: Challenge;
  currentUserId: string;
  tab: 'recibidos' | 'enviados';
  actionLoading: string | null;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const isPending = challenge.estado === 'pending';
  const isRecibido = tab === 'recibidos';
  const otherPlayer = isRecibido ? challenge.challenger : challenge.challenged;
  const isLoading = actionLoading === challenge.id;

  const fecha = challenge.fecha_propuesta.split('-').reverse().join('/');

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-gray-900">{otherPlayer?.nombre ?? 'Jugador'}</span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ESTADO_COLORS[challenge.estado]}`}>
              {ESTADO_LABELS[challenge.estado]}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>{fecha} — {challenge.hora_propuesta}h</span>
            {isPending && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                expira {new Date(challenge.expira_at).toLocaleDateString('es-AR')}
              </span>
            )}
          </div>
          {challenge.mensaje && (
            <p className="mt-2 text-sm text-gray-600 italic">"{challenge.mensaje}"</p>
          )}
          {challenge.resultado && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <Trophy className="w-4 h-4 text-yellow-500" />
              {challenge.resultado.ganador_id === currentUserId ? (
                <span className="text-green-600 font-medium">
                  Ganaste +{challenge.resultado.elo_delta_ganador} ELO
                  {challenge.resultado.score && ` — ${challenge.resultado.score}`}
                </span>
              ) : (
                <span className="text-red-600 font-medium">
                  Perdiste {challenge.resultado.elo_delta_perdedor} ELO
                  {challenge.resultado.score && ` — ${challenge.resultado.score}`}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Acciones para el desafiado cuando está pending */}
        {isRecibido && isPending && (
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => onReject(challenge.id)}
              disabled={isLoading}
              className="flex items-center gap-1 border border-red-300 text-red-600 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              Rechazar
            </button>
            <button
              onClick={() => onAccept(challenge.id)}
              disabled={isLoading}
              className="flex items-center gap-1 bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" />
              Aceptar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
