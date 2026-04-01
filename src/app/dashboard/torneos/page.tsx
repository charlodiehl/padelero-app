'use client';

import { useState } from 'react';
import { generateSingleElimination } from '@/lib/bracket-generator';
import { BracketView } from '@/components/tournament/BracketView';
import { GeneratedBracket } from '@/types/tournament';
import { supabase } from '@/lib/supabase';
import { Trophy, Plus, Trash2, ArrowRight, CheckCircle } from 'lucide-react';

type Step = 'form' | 'preview' | 'saved';

export default function TorneosDashboardPage() {
  const [step, setStep] = useState<Step>('form');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [clubId, setClubId] = useState('');
  const [participantInput, setParticipantInput] = useState('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [bracket, setBracket] = useState<GeneratedBracket | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addParticipant() {
    const trimmed = participantInput.trim();
    if (!trimmed) return;
    if (participants.includes(trimmed)) {
      setError('Ese participante ya fue agregado');
      return;
    }
    setParticipants((prev) => [...prev, trimmed]);
    setParticipantInput('');
    setError(null);
  }

  function removeParticipant(name: string) {
    setParticipants((prev) => prev.filter((p) => p !== name));
  }

  function handleBulkPaste(text: string) {
    const lines = text
      .split(/[\n,;]/)
      .map((l) => l.trim())
      .filter(Boolean);
    const unique = Array.from(new Set([...participants, ...lines]));
    setParticipants(unique);
    setParticipantInput('');
  }

  function generateBracket() {
    if (!name.trim()) { setError('Ingresá el nombre del torneo'); return; }
    if (!startDate) { setError('Ingresá la fecha de inicio'); return; }
    if (participants.length < 2) { setError('Se necesitan al menos 2 participantes'); return; }
    setError(null);
    try {
      const generated = generateSingleElimination(participants);
      setBracket(generated);
      setStep('preview');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error generando el cuadro');
    }
  }

  async function saveTournament() {
    if (!bracket) return;
    setSaving(true);
    setError(null);

    try {
      // 1. Create tournament
      const { data: tournament, error: tErr } = await supabase
        .from('tournaments')
        .insert({
          club_id: clubId || 'demo',
          name: name.trim(),
          format: 'single_elimination',
          start_date: startDate,
          status: 'open',
        })
        .select()
        .single();

      if (tErr) throw tErr;

      // 2. Insert participants
      const participantRows = participants.map((p, i) => ({
        tournament_id: tournament.id,
        name: p,
        seed: i + 1,
      }));
      const { data: savedParticipants, error: pErr } = await supabase
        .from('tournament_participants')
        .insert(participantRows)
        .select();

      if (pErr) throw pErr;

      // Build name->id map
      const nameToId: Record<string, string> = {};
      savedParticipants.forEach((p: { id: string; name: string }) => {
        nameToId[p.name] = p.id;
      });

      // 3. Insert all matches
      const matchRows = bracket.rounds.flatMap((round) =>
        round.matches.map((m) => ({
          tournament_id: tournament.id,
          round: m.round,
          match_number: m.match_number,
          player1_id: m.player1_name ? nameToId[m.player1_name] ?? null : null,
          player2_id: m.player2_name ? nameToId[m.player2_name] ?? null : null,
          status: m.status,
        }))
      );
      const { error: mErr } = await supabase.from('matches').insert(matchRows);
      if (mErr) throw mErr;

      setSavedId(tournament.id);
      setStep('saved');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error guardando el torneo');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <a href="/buscar" className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">P</span>
                </div>
                <span className="text-xl font-bold text-gray-900">Padelero</span>
              </a>
              <span className="text-gray-300 mx-2">/</span>
              <span className="text-gray-600 font-medium">Dashboard</span>
              <span className="text-gray-300 mx-2">/</span>
              <span className="text-primary-600 font-medium flex items-center gap-1">
                <Trophy className="w-4 h-4" />
                Torneos
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {step === 'form' && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Crear torneo</h1>
              <p className="text-gray-500 mt-1">
                Ingresá los datos y los participantes — el cuadro se genera automáticamente.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
                {error}
              </div>
            )}

            {/* Tournament details */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
              <h2 className="font-semibold text-gray-900">Datos del torneo</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del torneo *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej: Copa Verano 2026"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Fecha de inicio *
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Formato
                  </label>
                  <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="single_elimination">Eliminación directa</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Club ID (opcional)
                  </label>
                  <input
                    type="text"
                    value={clubId}
                    onChange={(e) => setClubId(e.target.value)}
                    placeholder="ID del club"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>
            </div>

            {/* Participants */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Participantes</h2>
                <span className="text-sm text-gray-500">{participants.length} inscriptos</span>
              </div>

              {/* Add one at a time */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={participantInput}
                  onChange={(e) => setParticipantInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addParticipant()}
                  placeholder="Nombre del jugador o pareja"
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <button
                  onClick={addParticipant}
                  className="flex items-center gap-1 px-3 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
                >
                  <Plus className="w-4 h-4" />
                  Agregar
                </button>
              </div>

              {/* Bulk paste */}
              <div>
                <label className="block text-xs text-gray-500 mb-1">
                  O pegá una lista (uno por línea, o separado por comas):
                </label>
                <textarea
                  rows={3}
                  placeholder="Juan Pérez&#10;María García&#10;Carlos López"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  onBlur={(e) => {
                    if (e.target.value.trim()) {
                      handleBulkPaste(e.target.value);
                      e.target.value = '';
                    }
                  }}
                />
              </div>

              {/* Participant list */}
              {participants.length > 0 && (
                <ul className="space-y-1 max-h-64 overflow-y-auto">
                  {participants.map((p, i) => (
                    <li
                      key={p}
                      className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-lg text-sm"
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-gray-400 text-xs w-5 text-right">{i + 1}.</span>
                        {p}
                      </span>
                      <button
                        onClick={() => removeParticipant(p)}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {participants.length > 0 && (
                <p className="text-xs text-gray-400">
                  Con {participants.length} participantes se generará un cuadro de{' '}
                  {nextPowerOf2(participants.length)} posiciones
                  {nextPowerOf2(participants.length) - participants.length > 0
                    ? ` (${nextPowerOf2(participants.length) - participants.length} BYE${nextPowerOf2(participants.length) - participants.length > 1 ? 's' : ''})`
                    : ''}
                  .
                </p>
              )}
            </div>

            <button
              onClick={generateBracket}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition"
            >
              Generar cuadro
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {step === 'preview' && bracket && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Vista previa del cuadro</h1>
                <p className="text-gray-500 mt-1">
                  {participants.length} participantes · {bracket.total_rounds} rondas
                </p>
              </div>
              <button
                onClick={() => setStep('form')}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                ← Volver
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
                {error}
              </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 p-6 overflow-x-auto">
              <BracketView bracket={bracket} tournamentName={name} />
            </div>

            <button
              onClick={saveTournament}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition disabled:opacity-60"
            >
              {saving ? 'Guardando...' : 'Confirmar y guardar torneo'}
              {!saving && <CheckCircle className="w-5 h-5" />}
            </button>
          </div>
        )}

        {step === 'saved' && (
          <div className="text-center py-16 space-y-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">¡Torneo creado!</h2>
            <p className="text-gray-500">{name}</p>
            {savedId && (
              <div className="flex flex-col sm:flex-row gap-3 justify-center mt-4">
                <a
                  href={`/dashboard/torneos/${savedId}`}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold hover:bg-primary-700 transition"
                >
                  Cargar resultados
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href={`/torneos/${savedId}`}
                  className="inline-flex items-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition"
                >
                  Ver cuadro público
                </a>
              </div>
            )}
            <div>
              <button
                onClick={() => {
                  setStep('form');
                  setName('');
                  setStartDate('');
                  setParticipants([]);
                  setBracket(null);
                  setSavedId(null);
                }}
                className="text-sm text-gray-500 hover:text-gray-700 underline"
              >
                Crear otro torneo
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function nextPowerOf2(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}
