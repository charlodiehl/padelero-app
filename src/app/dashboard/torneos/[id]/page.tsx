'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Tournament, TournamentParticipant, Match } from '@/types/tournament';
import { Trophy, ArrowLeft, CheckCircle, Clock, SkipForward } from 'lucide-react';

interface Props {
  params: { id: string };
}

interface RoundData {
  round_number: number;
  label: string;
  matches: Match[];
}

function getRoundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semifinal';
  if (fromEnd === 2) return 'Cuartos de final';
  if (fromEnd === 3) return 'Octavos de final';
  return `Ronda ${round}`;
}

export default function TorneoAdminPage({ params }: Props) {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [participants, setParticipants] = useState<TournamentParticipant[]>([]);
  const [rounds, setRounds] = useState<RoundData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [scoreInput, setScoreInput] = useState('');
  const [winnerId, setWinnerId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function loadTournament() {
    const { data: t, error: tErr } = await supabase
      .from('tournaments')
      .select('*')
      .eq('id', params.id)
      .single();
    if (tErr || !t) { setError('Torneo no encontrado'); setLoading(false); return; }

    const { data: ps } = await supabase
      .from('tournament_participants')
      .select('*')
      .eq('tournament_id', params.id)
      .order('seed', { ascending: true });

    const { data: ms } = await supabase
      .from('matches')
      .select('*')
      .eq('tournament_id', params.id)
      .order('round', { ascending: true })
      .order('match_number', { ascending: true });

    const idToName: Record<string, string> = {};
    (ps ?? []).forEach((p: TournamentParticipant) => { idToName[p.id] = p.name; });

    const allMatches: Match[] = (ms ?? []).map((m: Match) => ({
      ...m,
      player1_name: m.player1_id ? idToName[m.player1_id] ?? null : null,
      player2_name: m.player2_id ? idToName[m.player2_id] ?? null : null,
      winner_name: m.winner_id ? idToName[m.winner_id] ?? null : null,
    }));

    const roundMap: Record<number, Match[]> = {};
    allMatches.forEach((m) => {
      if (!roundMap[m.round]) roundMap[m.round] = [];
      roundMap[m.round].push(m);
    });

    const totalRounds = Math.max(...Object.keys(roundMap).map(Number), 0);
    const roundsData: RoundData[] = Object.entries(roundMap)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([roundNum, rMatches]) => ({
        round_number: Number(roundNum),
        label: getRoundLabel(Number(roundNum), totalRounds),
        matches: rMatches,
      }));

    setTournament(t);
    setParticipants(ps ?? []);
    setRounds(roundsData);
    setLoading(false);
  }

  useEffect(() => { loadTournament(); }, [params.id]);

  function openMatch(match: Match) {
    if (match.status === 'bye' || match.status === 'completed') return;
    if (!match.player1_id && !match.player2_id) return; // no players yet
    setSelectedMatch(match);
    setScoreInput(match.score ?? '');
    setWinnerId(match.winner_id ?? '');
    setSaveError(null);
  }

  async function saveResult() {
    if (!selectedMatch || !winnerId) { setSaveError('Seleccioná el ganador'); return; }
    setSaving(true);
    setSaveError(null);

    try {
      // Update the match
      const { error: mErr } = await supabase
        .from('matches')
        .update({
          score: scoreInput.trim() || null,
          winner_id: winnerId,
          status: 'completed',
        })
        .eq('id', selectedMatch.id);
      if (mErr) throw mErr;

      // Advance winner to next round: find next pending match in round+1
      // Matches are paired: match 1 winner goes to round+1 match 1, match 2 winner also → match 1
      const nextRound = selectedMatch.round + 1;
      const nextMatchNumber = Math.ceil(selectedMatch.match_number / 2);

      const { data: nextMatch } = await supabase
        .from('matches')
        .select('*')
        .eq('tournament_id', tournament!.id)
        .eq('round', nextRound)
        .eq('match_number', nextMatchNumber)
        .single();

      if (nextMatch) {
        // Put winner in the correct slot
        const isOddMatch = selectedMatch.match_number % 2 === 1;
        const updateField = isOddMatch ? 'player1_id' : 'player2_id';
        await supabase
          .from('matches')
          .update({ [updateField]: winnerId })
          .eq('id', nextMatch.id);
      }

      setSelectedMatch(null);
      await loadTournament();
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Error guardando resultado');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Cargando...</p>
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-red-500">{error ?? 'Error desconocido'}</p>
      </div>
    );
  }

  const totalMatches = rounds.flatMap((r) => r.matches);
  const completedCount = totalMatches.filter((m) => m.status === 'completed' || m.status === 'bye').length;
  const pendingCount = totalMatches.filter((m) => m.status === 'pending' && (m.player1_id || m.player2_id)).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <a href="/dashboard/torneos" className="flex items-center gap-2 text-gray-500 hover:text-gray-900">
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm">Torneos</span>
              </a>
              <span className="text-gray-300 mx-2">/</span>
              <span className="text-primary-600 font-medium flex items-center gap-1">
                <Trophy className="w-4 h-4" />
                {tournament.name}
              </span>
            </div>
            <a
              href={`/torneos/${tournament.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-primary-600 hover:underline"
            >
              Ver vista pública →
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-gray-900">{participants.length}</div>
            <div className="text-xs text-gray-500 mt-1">Participantes</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{completedCount}</div>
            <div className="text-xs text-gray-500 mt-1">Partidos jugados</div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <div className="text-2xl font-bold text-yellow-600">{pendingCount}</div>
            <div className="text-xs text-gray-500 mt-1">Pendientes</div>
          </div>
        </div>

        {/* Bracket with clickable matches */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 overflow-x-auto">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Cuadro — hacé clic en un partido para cargar el resultado
          </h2>
          <div className="flex gap-6 min-w-max pb-4">
            {rounds.map((round) => (
              <div key={round.round_number} className="flex flex-col gap-3">
                <div className="text-center">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    {round.label}
                  </span>
                </div>
                <div
                  className="flex flex-col justify-around"
                  style={{ gap: `${Math.pow(2, round.round_number - 1) * 8}px` }}
                >
                  {round.matches.map((match) => {
                    const canEdit =
                      match.status !== 'bye' &&
                      match.status !== 'completed' &&
                      (!!match.player1_id || !!match.player2_id);

                    return (
                      <button
                        key={match.id}
                        onClick={() => openMatch(match)}
                        disabled={!canEdit}
                        className={`w-52 rounded-lg border text-left transition
                          ${match.status === 'completed' ? 'border-green-200 bg-green-50' : ''}
                          ${match.status === 'bye' ? 'border-dashed border-gray-200 bg-gray-50' : ''}
                          ${canEdit ? 'border-primary-300 bg-white shadow-sm hover:border-primary-500 hover:shadow-md cursor-pointer' : ''}
                          ${!canEdit && match.status === 'pending' ? 'border-gray-200 bg-gray-50 opacity-50' : ''}
                        `}
                      >
                        <div className={`px-3 py-2 flex items-center justify-between gap-2 ${match.winner_id === match.player1_id && match.winner_id ? 'bg-green-100 rounded-t-lg' : ''}`}>
                          <span className={`text-sm truncate ${match.player1_name ? 'text-gray-800' : 'text-gray-300 italic text-xs'}`}>
                            {match.player1_name ?? 'Por definir'}
                          </span>
                          {match.winner_id === match.player1_id && match.player1_id && (
                            <CheckCircle className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                          )}
                        </div>
                        <div className="border-t border-gray-200" />
                        <div className={`px-3 py-2 flex items-center justify-between gap-2 ${match.winner_id === match.player2_id && match.winner_id ? 'bg-green-100 rounded-b-lg' : ''}`}>
                          <span className={`text-sm truncate ${match.player2_name ? 'text-gray-800' : 'text-gray-300 italic text-xs'}`}>
                            {match.status === 'bye' ? 'BYE' : (match.player2_name ?? 'Por definir')}
                          </span>
                          {match.winner_id === match.player2_id && match.player2_id && (
                            <CheckCircle className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                          )}
                        </div>
                        {match.score && (
                          <div className="px-3 py-1 border-t border-gray-100 text-xs text-gray-400 text-center">
                            {match.score}
                          </div>
                        )}
                        {canEdit && (
                          <div className="px-3 py-1 border-t border-primary-100 text-xs text-primary-500 text-center font-medium">
                            + Cargar resultado
                          </div>
                        )}
                        {match.status === 'completed' && !match.score && (
                          <div className="px-3 py-1 border-t border-green-100 text-xs text-green-500 text-center">
                            Completado
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Result Modal */}
      {selectedMatch && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Cargar resultado</h3>

            {saveError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2 text-sm">
                {saveError}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ganador *
              </label>
              <div className="space-y-2">
                {selectedMatch.player1_id && (
                  <button
                    onClick={() => setWinnerId(selectedMatch.player1_id!)}
                    className={`w-full px-4 py-3 rounded-lg border text-left text-sm font-medium transition
                      ${winnerId === selectedMatch.player1_id
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 text-gray-700 hover:border-gray-300'
                      }`}
                  >
                    {selectedMatch.player1_name}
                  </button>
                )}
                {selectedMatch.player2_id && (
                  <button
                    onClick={() => setWinnerId(selectedMatch.player2_id!)}
                    className={`w-full px-4 py-3 rounded-lg border text-left text-sm font-medium transition
                      ${winnerId === selectedMatch.player2_id
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 text-gray-700 hover:border-gray-300'
                      }`}
                  >
                    {selectedMatch.player2_name}
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Resultado (opcional)
              </label>
              <input
                type="text"
                value={scoreInput}
                onChange={(e) => setScoreInput(e.target.value)}
                placeholder="Ej: 6-3, 7-5"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setSelectedMatch(null)}
                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={saveResult}
                disabled={saving || !winnerId}
                className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 disabled:opacity-60"
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
