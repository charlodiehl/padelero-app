export type TournamentFormat = 'single_elimination' | 'double_elimination' | 'round_robin';
export type TournamentStatus = 'draft' | 'open' | 'in_progress' | 'completed' | 'cancelled';
export type MatchStatus = 'pending' | 'in_progress' | 'completed' | 'bye';

export interface Tournament {
  id: string;
  club_id: string;
  name: string;
  format: TournamentFormat;
  start_date: string;
  status: TournamentStatus;
  created_at: string;
  updated_at: string;
  // Join fields
  club_name?: string;
}

export interface TournamentParticipant {
  id: string;
  tournament_id: string;
  name: string;
  seed?: number;
  created_at: string;
}

export interface Match {
  id: string;
  tournament_id: string;
  round: number;
  match_number: number;
  player1_id: string | null;
  player2_id: string | null;
  player1_name: string | null;
  player2_name: string | null;
  score: string | null;
  winner_id: string | null;
  winner_name: string | null;
  status: MatchStatus;
  next_match_id: string | null;
}

export interface Bracket {
  tournament: Tournament;
  rounds: Round[];
  participants: TournamentParticipant[];
}

export interface Round {
  round_number: number;
  label: string;
  matches: Match[];
}

// Used for client-side bracket generation before persisting to DB
export interface GeneratedMatch {
  round: number;
  match_number: number;
  player1_name: string | null;
  player2_name: string | null;
  status: MatchStatus;
}

export interface GeneratedBracket {
  rounds: GeneratedRound[];
  total_rounds: number;
}

export interface GeneratedRound {
  round_number: number;
  label: string;
  matches: GeneratedMatch[];
}
