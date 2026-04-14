/**
 * Vista pública compartible del torneo Americano/Mexicano.
 * Server Component — se puede compartir con el link.
 */
import { createClient } from '@supabase/supabase-js';
import { notFound } from 'next/navigation';
import { AmericanoRound, AmericanoStanding } from '@/types/tournament';

interface Props {
  params: { id: string };
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
);

async function getTorneoData(id: string) {
  const [{ data: tournament }, { data: participants }, { data: rounds }, { data: standings }] =
    await Promise.all([
      supabase.from('tournaments').select('*').eq('id', id).single(),
      supabase.from('tournament_participants').select('id, name').eq('tournament_id', id),
      supabase.from('americano_rounds').select('*').eq('tournament_id', id).order('ronda_numero'),
      supabase
        .from('americano_standings')
        .select('*')
        .eq('tournament_id', id)
        .order('puntos', { ascending: false })
        .order('games_won', { ascending: false }),
    ]);

  return { tournament, participants, rounds, standings };
}

function groupByRonda(rounds: AmericanoRound[]): Map<number, AmericanoRound[]> {
  const map = new Map<number, AmericanoRound[]>();
  for (const r of rounds) {
    if (!map.has(r.ronda_numero)) map.set(r.ronda_numero, []);
    map.get(r.ronda_numero)!.push(r);
  }
  return map;
}

export default async function TorneoPublicoAmericanoPage({ params }: Props) {
  const { tournament, participants, rounds, standings } = await getTorneoData(params.id);

  if (!tournament || !['americano', 'mexicano'].includes(tournament.format)) {
    notFound();
  }

  const idToName: Record<string, string> = {};
  (participants ?? []).forEach((p: { id: string; name: string }) => {
    idToName[p.id] = p.name;
  });

  const enrichedRounds: AmericanoRound[] = (rounds ?? []).map((r) => ({
    ...r,
    player1_name: idToName[r.player1_id],
    player2_name: idToName[r.player2_id],
    player3_name: idToName[r.player3_id],
    player4_name: idToName[r.player4_id],
  }));

  const enrichedStandings: AmericanoStanding[] = (standings ?? []).map((s, idx) => ({
    ...s,
    player_name: idToName[s.player_id] ?? '—',
    posicion: idx + 1,
  }));

  const roundGroups = groupByRonda(enrichedRounds);
  const roundNumbers = Array.from(roundGroups.keys()).sort((a, b) => a - b);

  const statusLabel: Record<string, string> = {
    draft: 'Borrador',
    open: 'Inscripción abierta',
    in_progress: 'En curso',
    completed: 'Finalizado',
    cancelled: 'Cancelado',
  };

  const formatLabel = tournament.format === 'mexicano' ? 'Mexicano' : 'Americano';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full">
                  {formatLabel}
                </span>
                <span className="text-xs text-gray-400">
                  {statusLabel[tournament.status] ?? tournament.status}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">{tournament.name}</h1>
              <p className="text-sm text-gray-500 mt-1">
                {participants?.length ?? 0} jugadores · {roundNumbers.length} rondas
              </p>
            </div>
            {tournament.status === 'completed' && enrichedStandings[0] && (
              <div className="text-center shrink-0">
                <div className="text-2xl">🏆</div>
                <div className="text-sm font-bold text-gray-900 mt-1">{enrichedStandings[0].player_name}</div>
                <div className="text-xs text-gray-500">{enrichedStandings[0].puntos} pts</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Standings */}
        {enrichedStandings.length > 0 && (
          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-4">Clasificación</h2>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr className="text-xs text-gray-500">
                    <th className="px-4 py-3 text-left w-8">#</th>
                    <th className="px-4 py-3 text-left">Jugador</th>
                    <th className="px-4 py-3 text-right">Puntos</th>
                    <th className="px-4 py-3 text-right">PJ</th>
                    <th className="px-4 py-3 text-right hidden sm:table-cell">GF</th>
                    <th className="px-4 py-3 text-right hidden sm:table-cell">GC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {enrichedStandings.map((s, idx) => (
                    <tr
                      key={s.player_id}
                      className={`${idx === 0 && tournament.status === 'completed' ? 'bg-yellow-50' : ''}`}
                    >
                      <td className="px-4 py-3 text-gray-400 text-xs font-medium">
                        {idx === 0 && tournament.status === 'completed' ? '🥇' : idx + 1}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">{s.player_name}</td>
                      <td className="px-4 py-3 text-right font-bold text-primary-600">{s.puntos}</td>
                      <td className="px-4 py-3 text-right text-gray-500">{s.partidos_jugados}</td>
                      <td className="px-4 py-3 text-right text-gray-500 hidden sm:table-cell">{s.games_won}</td>
                      <td className="px-4 py-3 text-right text-gray-500 hidden sm:table-cell">{s.games_lost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Rondas */}
        {roundNumbers.length > 0 && (
          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-4">Rondas</h2>
            <div className="space-y-5">
              {roundNumbers.map((rondaNum) => {
                const rondaMatches = roundGroups.get(rondaNum) ?? [];
                const rondaCompleted = rondaMatches.every((r) => r.estado === 'completed');
                return (
                  <div key={rondaNum} className="bg-white rounded-xl border border-gray-200 p-5">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-gray-900 text-sm">Ronda {rondaNum}</h3>
                      {rondaCompleted ? (
                        <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                          Completada
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">
                          En juego
                        </span>
                      )}
                    </div>
                    <div className="space-y-2">
                      {rondaMatches.map((match, idx) => (
                        <div
                          key={match.id}
                          className={`rounded-lg border p-3
                            ${match.estado === 'completed' ? 'border-green-100 bg-green-50' : 'border-gray-100 bg-gray-50'}
                          `}
                        >
                          <div className="flex items-center gap-3">
                            {/* Cancha */}
                            <span className="text-xs text-gray-400 shrink-0 w-12">
                              {match.cancha_id ? `C${match.cancha_id}` : `C${idx + 1}`}
                            </span>
                            {/* Pareja A */}
                            <div className="flex-1 text-right">
                              <span className="text-sm font-medium text-gray-800">
                                {match.player1_name} / {match.player2_name}
                              </span>
                            </div>
                            {/* Score */}
                            <div className="shrink-0 text-center min-w-[64px]">
                              {match.estado === 'completed' ? (
                                <span className="font-bold text-sm text-gray-900">
                                  {match.score_a} — {match.score_b}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-400">vs</span>
                              )}
                            </div>
                            {/* Pareja B */}
                            <div className="flex-1 text-left">
                              <span className="text-sm font-medium text-gray-800">
                                {match.player3_name} / {match.player4_name}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Estado vacío */}
        {enrichedStandings.length === 0 && roundNumbers.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <div className="text-3xl mb-3">🎾</div>
            <h3 className="text-base font-semibold text-gray-700">Torneo pendiente de inicio</h3>
            <p className="text-sm text-gray-400 mt-1">Las rondas aparecerán aquí una vez que se inicie el torneo.</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-8 text-xs text-gray-400">
        Powered by <span className="font-semibold text-primary-600">Padelero.app</span>
      </footer>
    </div>
  );
}
