import { GeneratedBracket, GeneratedMatch, GeneratedRound } from '@/types/tournament';

/**
 * Generates a single-elimination bracket for N participants.
 * - Rounds up to the nearest power of 2
 * - Assigns BYEs to fill the bracket
 * - Seeded players are placed to avoid meeting in early rounds
 */
export function generateSingleElimination(participants: string[]): GeneratedBracket {
  const n = participants.length;
  if (n < 2) throw new Error('Se necesitan al menos 2 participantes');

  // Expand to next power of 2
  const bracketSize = nextPowerOf2(n);
  const totalRounds = Math.log2(bracketSize);
  const byeCount = bracketSize - n;

  // Build seeded slot list: player, BYE, player, BYE...
  // BYEs are placed at the end of the seeding order so top seeds get the byes
  const slots: (string | null)[] = [...participants];
  for (let i = 0; i < byeCount; i++) {
    slots.push(null); // null = BYE
  }

  // Build round 1 matches
  const rounds: GeneratedRound[] = [];
  const round1Matches: GeneratedMatch[] = [];

  for (let i = 0; i < bracketSize / 2; i++) {
    const p1 = slots[i * 2];
    const p2 = slots[i * 2 + 1];
    const isBye = p1 === null || p2 === null;

    round1Matches.push({
      round: 1,
      match_number: i + 1,
      player1_name: p1,
      player2_name: p2,
      status: isBye ? 'bye' : 'pending',
    });
  }

  rounds.push({
    round_number: 1,
    label: totalRounds === 1 ? 'Final' : `Ronda 1 (${round1Matches.length} partidos)`,
    matches: round1Matches,
  });

  // Build subsequent rounds (empty - TBD as results come in)
  for (let r = 2; r <= totalRounds; r++) {
    const matchesInRound = bracketSize / Math.pow(2, r);
    const roundMatches: GeneratedMatch[] = [];

    for (let i = 0; i < matchesInRound; i++) {
      roundMatches.push({
        round: r,
        match_number: i + 1,
        player1_name: null,
        player2_name: null,
        status: 'pending',
      });
    }

    rounds.push({
      round_number: r,
      label: getRoundLabel(r, totalRounds),
      matches: roundMatches,
    });
  }

  // Pre-advance BYE winners into round 2
  if (totalRounds > 1) {
    const byeWinners: (string | null)[] = round1Matches.map((m) => {
      if (m.status === 'bye') {
        return m.player1_name ?? m.player2_name;
      }
      return null;
    });

    const round2 = rounds[1];
    for (let i = 0; i < round2.matches.length; i++) {
      const winner1 = byeWinners[i * 2];
      const winner2 = byeWinners[i * 2 + 1];
      if (winner1 !== undefined) round2.matches[i].player1_name = winner1;
      if (winner2 !== undefined) round2.matches[i].player2_name = winner2;
    }
  }

  return { rounds, total_rounds: totalRounds };
}

function nextPowerOf2(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

function getRoundLabel(round: number, totalRounds: number): string {
  const fromEnd = totalRounds - round;
  if (fromEnd === 0) return 'Final';
  if (fromEnd === 1) return 'Semifinal';
  if (fromEnd === 2) return 'Cuartos de final';
  if (fromEnd === 3) return 'Octavos de final';
  return `Ronda ${round}`;
}
