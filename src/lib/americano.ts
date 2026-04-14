/**
 * Algoritmos de scheduling para torneos Americano y Mexicano de pádel.
 *
 * Americano: todos los jugadores rotan de pareja cada ronda.
 * Se usa el clásico algoritmo de round-robin para dobles (Berger modificado):
 *   - Fijamos el jugador 0, rotamos el resto en sentido horario
 *   - En cada ronda formamos pares de posiciones opuestas en el círculo
 *
 * Mexicano: igual que Americano pero las parejas de cada ronda se forman
 * según el ranking acumulado (1°+2° vs 3°+4°, etc.)
 */

export interface ScheduledMatch {
  /** índices en el array de jugadores (0-based) */
  pairA: [number, number]; // pareja A (player1, player2)
  pairB: [number, number]; // pareja B (player3, player4)
}

export interface ScheduledRound {
  ronda_numero: number;
  matches: ScheduledMatch[];
}

/**
 * Genera el schedule completo para formato Americano.
 *
 * Requiere que el número de jugadores sea múltiplo de 4.
 * Para N jugadores:
 *   - N/4 partidos por ronda (una pareja de pares por cancha)
 *   - N-1 rondas para cobertura completa (todos juegan con todos)
 *
 * Algoritmo: round-robin de círculo (Berger tables adaptado a dobles)
 */
export function generateAmericanoSchedule(n: number): ScheduledRound[] {
  if (n < 4 || n % 4 !== 0) {
    throw new Error(`Americano requiere múltiplo de 4 jugadores (recibido: ${n})`);
  }

  const rounds: ScheduledRound[] = [];
  const totalRounds = n - 1;
  const courtsPerRound = n / 4;

  // Círculo de Berger: posición 0 fija, las demás rotan
  const circle: number[] = Array.from({ length: n }, (_, i) => i);

  for (let r = 0; r < totalRounds; r++) {
    const matches: ScheduledMatch[] = [];

    // Dividimos el círculo en 2 mitades y apareamos posiciones opuestas
    // Primera mitad: circle[0..n/2-1]  /  Segunda mitad: circle[n/2..n-1] (invertida)
    const half = n / 2;
    const top = circle.slice(0, half);
    const bottom = circle.slice(half).reverse();

    // Cada par (top[i], bottom[i]) es un "partido de singles",
    // pero en dobles apareamos pares consecutivos:
    // Court k = (top[2k], top[2k+1]) vs (bottom[2k], bottom[2k+1])
    for (let c = 0; c < courtsPerRound; c++) {
      matches.push({
        pairA: [top[c * 2], top[c * 2 + 1]],
        pairB: [bottom[c * 2], bottom[c * 2 + 1]],
      });
    }

    rounds.push({ ronda_numero: r + 1, matches });

    // Rotar: fijamos circle[0], rotamos circle[1..n-1] un lugar hacia la derecha
    const last = circle[n - 1];
    for (let i = n - 1; i > 1; i--) {
      circle[i] = circle[i - 1];
    }
    circle[1] = last;
  }

  return rounds;
}

/**
 * Genera la siguiente ronda Mexicano según los standings actuales.
 *
 * Lógica:
 *  - Ordenar jugadores por puntos (desc) → [1°, 2°, 3°, 4°, ...]
 *  - Court 1: (1°,2°) vs (3°,4°)
 *  - Court 2: (5°,6°) vs (7°,8°)
 *  - etc.
 *
 * @param playerIds     IDs ordenados por posición (1° primero)
 * @param rondaNumero   Número de la ronda a generar
 */
export function generateMexicanoRound(
  playerIds: string[],
  rondaNumero: number
): { pairA: [string, string]; pairB: [string, string] }[] {
  const n = playerIds.length;
  if (n < 4 || n % 4 !== 0) {
    throw new Error(`Mexicano requiere múltiplo de 4 jugadores (recibido: ${n})`);
  }

  const matches: { pairA: [string, string]; pairB: [string, string] }[] = [];
  const courtsPerRound = n / 4;

  for (let c = 0; c < courtsPerRound; c++) {
    const base = c * 4;
    matches.push({
      pairA: [playerIds[base], playerIds[base + 1]],
      pairB: [playerIds[base + 2], playerIds[base + 3]],
    });
  }

  return matches;
}

/**
 * Dado el resultado de un partido (score_a, score_b), calcula cuántos
 * puntos recibe cada jugador según el sistema de puntuación Americano.
 *
 * Sistema estándar:
 *   - Cada jugador de la pareja ganadora recibe score_a (si ganó) o score_b (si perdió)
 *   - Es decir: cada jugador acumula los juegos que ganó su pareja en ese partido
 *
 * Ejemplo: 6-4 → jugadores de pareja A reciben 6 puntos, pareja B recibe 4 puntos.
 */
export function calcPuntosPartido(
  score_a: number,
  score_b: number
): { puntosA: number; puntosB: number } {
  return { puntosA: score_a, puntosB: score_b };
}
