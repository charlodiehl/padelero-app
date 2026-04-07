/**
 * Tests unitarios para el sistema ELO — PAD-35
 * Correr con: npm test
 */

import {
  calculateElo,
  expectedScore,
  getKFactor,
  ELO_INITIAL,
  K_NEW,
  K_ESTABLISHED,
  ESTABLISHED_THRESHOLD,
} from '../elo';

// ---------------------------------------------------------------------------
// getKFactor
// ---------------------------------------------------------------------------
describe('getKFactor', () => {
  it('retorna K=32 para jugadores con menos de 10 partidos', () => {
    expect(getKFactor(0)).toBe(K_NEW);
    expect(getKFactor(9)).toBe(K_NEW);
  });

  it('retorna K=16 para jugadores con 10 o más partidos', () => {
    expect(getKFactor(10)).toBe(K_ESTABLISHED);
    expect(getKFactor(100)).toBe(K_ESTABLISHED);
  });
});

// ---------------------------------------------------------------------------
// expectedScore
// ---------------------------------------------------------------------------
describe('expectedScore', () => {
  it('es 0.5 cuando ambos jugadores tienen el mismo rating', () => {
    expect(expectedScore(1200, 1200)).toBeCloseTo(0.5);
  });

  it('es mayor a 0.5 para el jugador con más rating', () => {
    expect(expectedScore(1400, 1200)).toBeGreaterThan(0.5);
  });

  it('es menor a 0.5 para el jugador con menos rating', () => {
    expect(expectedScore(1000, 1200)).toBeLessThan(0.5);
  });

  it('con diferencia de 400 puntos, el favorito tiene ~0.91 de prob.', () => {
    // E(rA=1600, rB=1200) ≈ 0.909
    expect(expectedScore(1600, 1200)).toBeCloseTo(0.909, 2);
  });
});

// ---------------------------------------------------------------------------
// calculateElo — casos básicos
// ---------------------------------------------------------------------------
describe('calculateElo', () => {
  it('el ganador sube puntos y el perdedor baja', () => {
    const winner = { rating: 1200, gamesPlayed: 0 };
    const loser = { rating: 1200, gamesPlayed: 0 };
    const result = calculateElo(winner, loser);

    expect(result.newRatingWinner).toBeGreaterThan(winner.rating);
    expect(result.newRatingLoser).toBeLessThan(loser.rating);
  });

  it('eloChange es positivo', () => {
    const winner = { rating: 1200, gamesPlayed: 5 };
    const loser = { rating: 1200, gamesPlayed: 5 };
    const result = calculateElo(winner, loser);
    expect(result.eloChange).toBeGreaterThan(0);
  });

  it('jugadores iguales (K=32): delta ≈ 16 puntos cada uno', () => {
    const winner = { rating: 1200, gamesPlayed: 0 };
    const loser = { rating: 1200, gamesPlayed: 0 };
    const result = calculateElo(winner, loser);
    // Con K=32 y prob=0.5: delta = 32*(1-0.5) = 16
    expect(result.eloChange).toBe(16);
    expect(result.newRatingWinner).toBe(1216);
    expect(result.newRatingLoser).toBe(1184);
  });

  it('jugadores iguales (K=16, establecidos): delta ≈ 8 puntos', () => {
    const winner = { rating: 1200, gamesPlayed: 20 };
    const loser = { rating: 1200, gamesPlayed: 20 };
    const result = calculateElo(winner, loser);
    expect(result.eloChange).toBe(8);
    expect(result.newRatingWinner).toBe(1208);
    expect(result.newRatingLoser).toBe(1192);
  });

  it('favorito gana: delta es pequeño', () => {
    // Si el ganador ya tiene 400 puntos más, gana poco
    const winner = { rating: 1600, gamesPlayed: 20 };
    const loser = { rating: 1200, gamesPlayed: 20 };
    const result = calculateElo(winner, loser);
    expect(result.eloChange).toBeLessThan(5); // gana muy poco porque ya era favorito
  });

  it('underdog gana: delta es grande', () => {
    // Si el perdedor era favorito, el underdog gana muchos puntos
    const winner = { rating: 1200, gamesPlayed: 20 };
    const loser = { rating: 1600, gamesPlayed: 20 };
    const result = calculateElo(winner, loser);
    expect(result.eloChange).toBeGreaterThan(10); // gana bastante porque era underdog
  });

  it('ELO inicial por defecto es 1200', () => {
    expect(ELO_INITIAL).toBe(1200);
  });

  it('umbral de jugador establecido es 10 partidos', () => {
    expect(ESTABLISHED_THRESHOLD).toBe(10);
  });
});
