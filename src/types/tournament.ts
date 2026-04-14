export type TournamentFormat = 'single_elimination' | 'double_elimination' | 'round_robin' | 'americano' | 'mexicano';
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

// ── Americano / Mexicano ────────────────────────────────────────────────────

export interface AmericanoRound {
  id: string;
  tournament_id: string;
  ronda_numero: number;
  player1_id: string;
  player2_id: string;
  player3_id: string;
  player4_id: string;
  // joined names (populated by API)
  player1_name?: string;
  player2_name?: string;
  player3_name?: string;
  player4_name?: string;
  score_a: number | null;
  score_b: number | null;
  cancha_id: string | null;
  estado: 'pending' | 'completed';
  created_at: string;
  updated_at: string;
}

export interface AmericanoStanding {
  id: string;
  tournament_id: string;
  player_id: string;
  player_name?: string; // joined
  puntos: number;
  partidos_jugados: number;
  games_won: number;
  games_lost: number;
  posicion: number | null;
}
