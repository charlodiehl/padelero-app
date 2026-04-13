import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { Tournament, TournamentParticipant, Match, Bracket, Round } from '@/types/tournament';

function getRoundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semifinal';
  if (fromEnd === 2) return 'Cuartos de final';
  if (fromEnd === 3) return 'Octavos de final';
  return `Ronda ${round}`;
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params;

  const [tournamentRes, participantsRes, matchesRes] = await Promise.all([
    supabaseAdmin.from('tournaments').select('*').eq('id', id).single(),
    supabaseAdmin
      .from('tournament_participants')
      .select('*')
      .eq('tournament_id', id)
      .order('seed', { ascending: true }),
    supabaseAdmin
      .from('matches')
      .select('*')
      .eq('tournament_id', id)
      .order('round', { ascending: true })
      .order('match_number', { ascending: true }),
  ]);

  if (tournamentRes.error || !tournamentRes.data) {
    return NextResponse.json({ error: 'Torneo no encontrado' }, { status: 404 });
  }

  const tournament = tournamentRes.data as Tournament;
  const participants = (participantsRes.data ?? []) as TournamentParticipant[];
  const matches = (matchesRes.data ?? []) as Match[];

  // Build participant lookup
  const idToParticipant: Record<string, TournamentParticipant> = {};
  participants.forEach((p) => { idToParticipant[p.id] = p; });

  // Group matches into rounds
  const roundMap: Record<number, Match[]> = {};
  matches.forEach((m) => {
    if (!roundMap[m.round]) roundMap[m.round] = [];
    roundMap[m.round].push(m);
  });

  const roundNumbers = Object.keys(roundMap).map(Number).sort((a, b) => a - b);
  const totalRounds = roundNumbers.length > 0 ? Math.max(...roundNumbers) : 0;

  const rounds: Round[] = roundNumbers.map((r) => ({
    round_number: r,
    label: getRoundLabel(r, totalRounds),
    matches: roundMap[r].map((m) => ({
      ...m,
      player1_name: m.player1_id ? (idToParticipant[m.player1_id]?.name ?? null) : null,
      player2_name: m.player2_id ? (idToParticipant[m.player2_id]?.name ?? null) : null,
      winner_name: m.winner_id ? (idToParticipant[m.winner_id]?.name ?? null) : null,
    })),
  }));

  const bracket: Bracket = {
    tournament,
    rounds,
    participants,
  };

  return NextResponse.json(bracket);
}
