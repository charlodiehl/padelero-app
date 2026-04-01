'use client';

import { GeneratedBracket, GeneratedMatch } from '@/types/tournament';

interface BracketViewProps {
  bracket: GeneratedBracket;
  tournamentName: string;
}

export function BracketView({ bracket, tournamentName }: BracketViewProps) {
  return (
    <div className="w-full overflow-x-auto">
      <h2 className="text-xl font-bold text-gray-900 mb-6">{tournamentName}</h2>
      <div className="flex gap-6 min-w-max pb-4">
        {bracket.rounds.map((round) => (
          <div key={round.round_number} className="flex flex-col gap-3">
            <div className="text-center">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {round.label}
              </span>
            </div>
            <div
              className="flex flex-col justify-around"
              style={{ gap: `${Math.pow(2, round.round_number - 1) * 8}px` }}
            >
              {round.matches.map((match) => (
                <MatchCard key={`${round.round_number}-${match.match_number}`} match={match} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MatchCard({ match }: { match: GeneratedMatch }) {
  const isBye = match.status === 'bye';
  const p1 = match.player1_name;
  const p2 = match.player2_name;

  return (
    <div className={`w-48 rounded-lg border ${isBye ? 'border-dashed border-gray-200 bg-gray-50' : 'border-gray-200 bg-white shadow-sm'}`}>
      <PlayerSlot
        name={p1}
        isWinner={false}
        isBye={isBye && p1 === null}
        isAdvancing={isBye && p1 !== null}
      />
      <div className="border-t border-gray-200" />
      <PlayerSlot
        name={p2}
        isWinner={false}
        isBye={isBye && p2 === null}
        isAdvancing={isBye && p2 !== null}
      />
    </div>
  );
}

function PlayerSlot({
  name,
  isWinner,
  isBye,
  isAdvancing,
}: {
  name: string | null;
  isWinner: boolean;
  isBye: boolean;
  isAdvancing: boolean;
}) {
  return (
    <div
      className={`px-3 py-2 flex items-center gap-2 rounded-lg
        ${isWinner ? 'bg-green-50 font-semibold text-green-800' : ''}
        ${isBye ? 'text-gray-300 italic text-xs' : ''}
        ${isAdvancing ? 'text-primary-700 font-medium' : ''}
        ${!isWinner && !isBye && !isAdvancing ? 'text-gray-700 text-sm' : ''}
      `}
    >
      {isBye ? (
        <span>BYE</span>
      ) : name ? (
        <span className="truncate">{name}</span>
      ) : (
        <span className="text-gray-300 text-xs italic">Por definir</span>
      )}
      {isAdvancing && (
        <span className="ml-auto text-xs text-green-600 font-medium">✓</span>
      )}
    </div>
  );
}
