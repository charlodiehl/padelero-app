'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Tournament } from '@/types/tournament';
import { AmericanoRound, AmericanoStanding } from '@/types/tournament';
import { Trophy, ArrowLeft, Play, ChevronRight, RefreshCw } from 'lucide-react';

interface Props {
  params: { id: string };
}

function StatusBadge({ status }: { status: Tournament['status'] }) {
  const map: Record<Tournament['status'], { label: string; cls: string }> = {
    draft:       { label: 'Borrador',    cls: 'bg-gray-100 text-gray-600' },
    open:        { label: 'Inscripción', cls: 'bg-blue-100 text-blue-700' },
    in_progress: { label: 'En curso',    cls: 'bg-yellow-100 text-yellow-700' },
    completed:   { label: 'Finalizado',  cls: 'bg-green-100 text-green-700' },
    cancelled:   { label: 'Cancelado',   cls: 'bg-red-100 text-red-600' },
  };
  const { label, cls } = map[status] ?? { label: status, cls: 'bg-gray-100 text-gray-600' };
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${cls}`}>
      {label}
    </span>
  );
}

function FormatBadge({ format }: { format: string }) {
  return (
    <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 capitalize">
      {format}
    </span>
  );
}

/** Agrupa las rondas por número */
function groupByRonda(rounds: AmericanoRound[]): Map<number, AmericanoRound[]> {
  const map = new Map<number, AmericanoRound[]>();
  for (const r of rounds) {
    if (!map.has(r.ronda_numero)) map.set(r.ronda_numero, []);
    map.get(r.ronda_numero)!.push(r);
  }
  return map;
}

export default function TorneoAmericanoAdminPage({ params }: Props) {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [rounds, setRounds] = useState<AmericanoRound[]>([]);
  const [standings, setStandings] = useState<AmericanoStanding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal de resultado
  const [selectedRound, setSelectedRound] = useState<AmericanoRound | null>(null);
  const [scoreA, setScoreA] = useState('');
  const [scoreB, setScoreB] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  // Estado de acciones
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [generatingNext, setGeneratingNext] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const { data: t } = await supabase
      .from('tournaments')
      .select('*')
      .eq('id', params.id)
      .single();

    if (!t) { setError('Torneo no encontrado'); setLoading(false); return; }
    setTournament(t);

    if (t.status === 'in_progress' || t.status === 'completed') {
      const [roundsRes, standingsRes] = await Promise.all([
        fetch(`/api/torneos/${params.id}/rounds`),
        fetch(`/api/torneos/${params.id}/standings`),
      ]);
      const roundsJson = await roundsRes.json();
      const standingsJson = await standingsRes.json();
      setRounds(roundsJson.rounds ?? []);
      setStandings(standingsJson.standings ?? []);
    }
    setLoading(false);
  }, [params.id]);

  useEffect(() => { loadData(); }, [loadData]);

  async function startTournament() {
    if (!tournament) return;
    setStarting(true);
    setStartError(null);
    try {
      const res = await fetch(`/api/torneos/${tournament.id}/start-americano`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al iniciar');
      setSaveSuccess(json.message);
      await loadData();
    } catch (e) {
      setStartError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setStarting(false);
    }
  }

  async function generateNextMexicanoRound() {
    if (!tournament) return;
    setGeneratingNext(true);
    setGenError(null);
    try {
      const res = await fetch(`/api/torneos/${tournament.id}/next-mexicano-round`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al generar ronda');
      setSaveSuccess(json.message);
      await loadData();
    } catch (e) {
      setGenError(e instanceof Error ? e.message : 'Error desconocido');
    } finally {
      setGeneratingNext(false);
    }
  }

  function openScoreModal(round: AmericanoRound) {
    if (round.estado === 'completed') return;
    setSelectedRound(round);
    setScoreA(round.score_a !== null ? String(round.score_a) : '');
    setScoreB(round.score_b !== null ? String(round.score_b) : '');
    setSaveError(null);
  }

  async function saveScore() {
    if (!selectedRound || !tournament) return;
    const a = parseInt(scoreA, 10);
    const b = parseInt(scoreB, 10);
    if (isNaN(a) || isNaN(b) || a < 0 || b < 0) {
      setSaveError('Ingresá puntajes válidos (números ≥ 0)');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(
        `/api/torneos/${tournament.id}/rounds/${selectedRound.id}/score`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ score_a: a, score_b: b }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Error al guardar');
      setSaveSuccess('Resultado guardado');
      setSelectedRound(null);
      await loadData();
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

  const format = tournament.format as 'americano' | 'mexicano';
  const canStart = ['draft', 'open'].includes(tournament.status);
  const isInProgress = tournament.status === 'in_progress';
  const isCompleted = tournament.status === 'completed';

  const roundGroups = groupByRonda(rounds);
  const roundNumbers = Array.from(roundGroups.keys()).sort((a, b) => a - b);
  const lastRondaNum = roundNumbers[roundNumbers.length - 1] ?? 0;
  const lastRondaPending =
    lastRondaNum > 0 &&
    (roundGroups.get(lastRondaNum) ?? []).some((r) => r.estado === 'pending');
  const canGenerateNext = format === 'mexicano' && isInProgress && !lastRondaPending;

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
              <span className="text-primary-600 font-medium flex items-center gap-2">
                <Trophy className="w-4 h-4" />
                {tournament.name}
              </span>
              <StatusBadge status={tournament.status} />
              <FormatBadge format={format} />
            </div>
            <div className="flex items-center gap-3">
              {canStart && (
                <button
                  onClick={startTournament}
                  disabled={starting}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 disabled:opacity-60 transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  {starting ? 'Iniciando...' : 'Iniciar torneo'}
                </button>
              )}
              {canGenerateNext && (
                <button
                  onClick={generateNextMexicanoRound}
                  disabled={generatingNext}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white text-sm font-semibold rounded-lg hover:bg-purple-700 disabled:opacity-60 transition"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  {generatingNext ? 'Generando...' : 'Siguiente ronda'}
                </button>
              )}
              <a
                href={`/torneos/${tournament.id}/americano`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary-600 hover:underline"
              >
                Vista pública →
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Alertas */}
        {startError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{startError}</div>
        )}
        {genError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">{genError}</div>
        )}
        {saveSuccess && (
          <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg px-4 py-3 text-sm flex items-center justify-between">
            <span>{saveSuccess}</span>
            <button onClick={() => setSaveSuccess(null)} className="text-green-600 hover:text-green-800">✕</button>
          </div>
        )}

        {/* Completado */}
        {isCompleted && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
            <Trophy className="w-10 h-10 text-yellow-500 mx-auto mb-2" />
            <h3 className="text-lg font-bold text-green-800">¡Torneo finalizado!</h3>
            {standings[0] && (
              <p className="text-sm text-green-700 mt-1">
                Ganador: <strong>{standings[0].player_name}</strong> con {standings[0].puntos} puntos
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Standings */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-500" />
                Clasificación
              </h2>
              {standings.length === 0 ? (
                <p className="text-sm text-gray-400">Sin datos aún</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-400 border-b border-gray-100">
                      <th className="pb-2 text-left w-6">#</th>
                      <th className="pb-2 text-left">Jugador</th>
                      <th className="pb-2 text-right">Pts</th>
                      <th className="pb-2 text-right">PJ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {standings.map((s, idx) => (
                      <tr key={s.player_id} className={idx === 0 ? 'font-semibold' : ''}>
                        <td className="py-2 text-gray-400 text-xs">{idx + 1}</td>
                        <td className="py-2 text-gray-800 truncate max-w-[120px]">{s.player_name}</td>
                        <td className="py-2 text-right text-primary-600 font-semibold">{s.puntos}</td>
                        <td className="py-2 text-right text-gray-400">{s.partidos_jugados}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Rondas */}
          <div className="lg:col-span-2 space-y-5">
            {roundNumbers.length === 0 && isInProgress && (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400 text-sm">
                Iniciá el torneo para ver las rondas
              </div>
            )}

            {roundNumbers.map((rondaNum) => {
              const rondaMatches = roundGroups.get(rondaNum) ?? [];
              const rondaCompleted = rondaMatches.every((r) => r.estado === 'completed');
              return (
                <div key={rondaNum} className="bg-white rounded-xl border border-gray-200 p-5">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900">Ronda {rondaNum}</h3>
                    {rondaCompleted ? (
                      <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">Completada</span>
                    ) : (
                      <span className="text-xs font-semibold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">En juego</span>
                    )}
                  </div>
                  <div className="space-y-3">
                    {rondaMatches.map((match, idx) => (
                      <button
                        key={match.id}
                        onClick={() => openScoreModal(match)}
                        disabled={match.estado === 'completed' || !isInProgress}
                        className={`w-full rounded-lg border p-3 text-left transition
                          ${match.estado === 'completed'
                            ? 'border-green-200 bg-green-50 cursor-default'
                            : isInProgress
                              ? 'border-primary-200 bg-white hover:border-primary-400 hover:shadow-sm cursor-pointer'
                              : 'border-gray-200 bg-gray-50 cursor-default opacity-60'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-4">
                          {/* Pareja A */}
                          <div className="flex-1 text-center">
                            <div className="text-sm font-medium text-gray-800">
                              {match.player1_name} / {match.player2_name}
                            </div>
                            {match.estado === 'completed' && (
                              <div className="text-lg font-bold text-primary-600 mt-1">{match.score_a}</div>
                            )}
                          </div>
                          {/* vs */}
                          <div className="text-xs text-gray-400 font-semibold shrink-0">vs</div>
                          {/* Pareja B */}
                          <div className="flex-1 text-center">
                            <div className="text-sm font-medium text-gray-800">
                              {match.player3_name} / {match.player4_name}
                            </div>
                            {match.estado === 'completed' && (
                              <div className="text-lg font-bold text-primary-600 mt-1">{match.score_b}</div>
                            )}
                          </div>
                          {/* Cancha */}
                          <div className="text-xs text-gray-400 shrink-0">
                            {match.cancha_id ? `Cancha ${match.cancha_id}` : `C${idx + 1}`}
                          </div>
                        </div>
                        {match.estado !== 'completed' && isInProgress && (
                          <div className="mt-2 text-center text-xs text-primary-500 font-medium">
                            + Cargar resultado
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Botón refresh */}
            {isInProgress && (
              <button
                onClick={loadData}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mx-auto"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Actualizar datos
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Modal de resultado */}
      {selectedRound && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">Cargar resultado</h3>

            <div className="bg-gray-50 rounded-lg p-3 text-center text-sm text-gray-700">
              <div className="font-semibold">{selectedRound.player1_name} / {selectedRound.player2_name}</div>
              <div className="text-gray-400 text-xs my-1">vs</div>
              <div className="font-semibold">{selectedRound.player3_name} / {selectedRound.player4_name}</div>
            </div>

            {saveError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2 text-sm">{saveError}</div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Puntaje {selectedRound.player1_name?.split(' ')[0]} / {selectedRound.player2_name?.split(' ')[0]}
                </label>
                <input
                  type="number"
                  min="0"
                  value={scoreA}
                  onChange={(e) => setScoreA(e.target.value)}
                  placeholder="0"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-center text-lg font-bold focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Puntaje {selectedRound.player3_name?.split(' ')[0]} / {selectedRound.player4_name?.split(' ')[0]}
                </label>
                <input
                  type="number"
                  min="0"
                  value={scoreB}
                  onChange={(e) => setScoreB(e.target.value)}
                  placeholder="0"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-center text-lg font-bold focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setSelectedRound(null)}
                className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={saveScore}
                disabled={saving || scoreA === '' || scoreB === ''}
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
