import { supabase } from '@/lib/supabase';
import { notFound } from 'next/navigation';
import { Tournament, TournamentParticipant, Match, GeneratedBracket, GeneratedRound, GeneratedMatch } from '@/types/tournament';
import { BracketView } from '@/components/tournament/BracketView';
import { Trophy, Calendar, Users } from 'lucide-react';

interface Props {
  params: { id: string };
}

async function getTournament(id: string): Promise<{
  tournament: Tournament;
  participants: TournamentParticipant[];
  bracket: GeneratedBracket;
} | null> {
  const { data: tournament, error: tErr } = await supabase
    .from('tournaments')
    .select('*')
    .eq('id', id)
    .single();

  if (tErr || !tournament) return null;

  const { data: participants } = await supabase
    .from('tournament_participants')
    .select('*')
    .eq('tournament_id', id)
    .order('seed', { ascending: true });

  const { data: matches } = await supabase
    .from('matches')
    .select('*')
    .eq('tournament_id', id)
    .order('round', { ascending: true })
    .order('match_number', { ascending: true });

  // Build name lookup from participants
  const idToName: Record<string, string> = {};
  (participants ?? []).forEach((p: TournamentParticipant) => {
    idToName[p.id] = p.name;
  });

  // Group matches into rounds
  const roundMap: Record<number, Match[]> = {};
  (matches ?? []).forEach((m: Match) => {
    if (!roundMap[m.round]) roundMap[m.round] = [];
    roundMap[m.round].push(m);
  });

  const totalRounds = Math.max(...Object.keys(roundMap).map(Number), 0);
  const rounds: GeneratedRound[] = Object.entries(roundMap).map(([roundNum, rMatches]) => {
    const r = Number(roundNum);
    return {
      round_number: r,
      label: getRoundLabel(r, totalRounds),
      matches: rMatches.map((m): GeneratedMatch => ({
        round: m.round,
        match_number: m.match_number,
        player1_name: m.player1_id ? idToName[m.player1_id] ?? null : null,
        player2_name: m.player2_id ? idToName[m.player2_id] ?? null : null,
        status: m.status,
      })),
    };
  });

  return {
    tournament,
    participants: participants ?? [],
    bracket: { rounds, total_rounds: totalRounds },
  };
}

function getRoundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semifinal';
  if (fromEnd === 2) return 'Cuartos de final';
  if (fromEnd === 3) return 'Octavos de final';
  return `Ronda ${round}`;
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('es-AR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export default async function TorneoPublicPage({ params }: Props) {
  const data = await getTournament(params.id);

  if (!data) notFound();

  const { tournament, participants, bracket } = data;

  const statusLabels: Record<string, string> = {
    draft: 'Borrador',
    open: 'Inscripciones abiertas',
    in_progress: 'En curso',
    completed: 'Finalizado',
    cancelled: 'Cancelado',
  };

  const statusColors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-600',
    open: 'bg-blue-100 text-blue-700',
    in_progress: 'bg-yellow-100 text-yellow-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-600',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <a href="/buscar" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">P</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Padelero</span>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Tournament header */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <Trophy className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{tournament.name}</h1>
                <p className="text-gray-500 text-sm">Eliminación directa</p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${statusColors[tournament.status] ?? 'bg-gray-100 text-gray-600'}`}
            >
              {statusLabels[tournament.status] ?? tournament.status}
            </span>
          </div>

          <div className="flex flex-wrap gap-6 mt-4 text-sm text-gray-600">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-gray-400" />
              {formatDate(tournament.start_date)}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-gray-400" />
              {participants.length} participantes
            </span>
          </div>
        </div>

        {/* Bracket */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Cuadro</h2>
          {bracket.rounds.length > 0 ? (
            <BracketView bracket={bracket} tournamentName="" />
          ) : (
            <p className="text-gray-400 text-sm">El cuadro aún no fue generado.</p>
          )}
        </div>

        {/* Participants list */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Participantes ({participants.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {participants.map((p, i) => (
              <div key={p.id} className="flex items-center gap-2 py-2 px-3 bg-gray-50 rounded-lg text-sm">
                <span className="text-gray-400 text-xs">{i + 1}.</span>
                <span className="text-gray-700 truncate">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
