/**
 * ELO Rating System for Padelero.app
 * Feature: PAD-35 (base) + PAD-59 (tournament integration)
 *
 * Fórmula estándar ELO:
 * - K=32 para jugadores nuevos (< 10 partidos)
 * - K=16 para jugadores establecidos (>= 10 partidos)
 * - ELO inicial: 1200
 */

export const ELO_INITIAL = 1200;
export const K_NEW = 32;    // jugadores con < 10 partidos
export const K_ESTABLISHED = 16; // jugadores con >= 10 partidos
export const ESTABLISHED_THRESHOLD = 10;

export type MatchResult = 'win' | 'loss' | 'draw';

export interface EloPlayer {
  rating: number;
  gamesPlayed: number;
}

export interface EloResult {
  newRatingWinner: number;
  newRatingLoser: number;
  eloChange: number; // puntos que ganó el ganador (mismo que perdió el perdedor)
}

/**
 * Retorna el factor K para un jugador según su experiencia.
 */
export function getKFactor(gamesPlayed: number): number {
  return gamesPlayed < ESTABLISHED_THRESHOLD ? K_NEW : K_ESTABLISHED;
}

/**
 * Calcula la probabilidad esperada de victoria para playerA contra playerB.
 * Fórmula estándar: E = 1 / (1 + 10^((ratingB - ratingA) / 400))
 */
export function expectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

/**
 * Calcula los nuevos ratings ELO después de un partido.
 *
 * @param winner - jugador que ganó { rating, gamesPlayed }
 * @param loser  - jugador que perdió { rating, gamesPlayed }
 * @returns nuevos ratings y el delta de puntos
 */
export function calculateElo(winner: EloPlayer, loser: EloPlayer): EloResult {
  const expectedWinner = expectedScore(winner.rating, loser.rating);
  const expectedLoser = expectedScore(loser.rating, winner.rating);

  const kWinner = getKFactor(winner.gamesPlayed);
  const kLoser = getKFactor(loser.gamesPlayed);

  // Score real: ganador = 1, perdedor = 0
  const newRatingWinner = Math.round(winner.rating + kWinner * (1 - expectedWinner));
  const newRatingLoser = Math.round(loser.rating + kLoser * (0 - expectedLoser));

  // Delta desde la perspectiva del ganador (siempre positivo)
  const eloChange = newRatingWinner - winner.rating;

  return { newRatingWinner, newRatingLoser, eloChange };
}
