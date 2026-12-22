import type { Player } from "@common/types";

export const BRACKET_SIZES = [4, 8, 16, 32] as const;
export const MIN_PLAYERS = 2;

export type Slot = "playerOneId" | "playerTwoId";
export const SLOTS: Slot[] = ["playerOneId", "playerTwoId"];

// setup: paikkoja täytetään, active: pelejä pelataan, complete: voittaja selvä
export type TournamentStatus = "setup" | "active" | "complete";

export interface BracketMatch {
  id: number;
  round: number;
  matchNumber: number;
  playerOneId: number | null;
  playerTwoId: number | null;
  winnerId: number | null;
}

export interface TournamentMatch extends BracketMatch {
  playerOne: Player | null;
  playerTwo: Player | null;
  winner: Player | null;
  updatedAt: string;
}

export interface Tournament {
  id: number;
  name: string;
  status: TournamentStatus;
  createdAt: string;
  matches: TournamentMatch[];
}

/** Positions of every match in an empty bracket, first round first. */
export const createEmptyBracket = (size: number) => {
  const positions: Pick<BracketMatch, "round" | "matchNumber">[] = [];
  for (let round = 1, count = size / 2; count >= 1; round += 1, count /= 2)
    for (let matchNumber = 0; matchNumber < count; matchNumber += 1)
      positions.push({ round, matchNumber });
  return positions;
};

export const groupByRound = <T extends BracketMatch>(matches: T[]): T[][] => {
  const roundCount = Math.max(0, ...matches.map(({ round }) => round));
  return Array.from({ length: roundCount }, (_, index) =>
    matches
      .filter(({ round }) => round === index + 1)
      .sort((a, b) => a.matchNumber - b.matchNumber),
  );
};

/**
 * Moves winners to the next round and gives a walkover to players whose
 * opponent's side of the bracket is empty. Recorded winners are kept.
 */
export const settleBracket = <T extends BracketMatch>(matches: T[]): T[] => {
  // Mitä kukin edellisen kierroksen ottelu antaa seuraavalle
  let previous: { playerId: number | null; isEmpty: boolean }[] = [];

  return groupByRound(matches).flatMap((round) => {
    const settled = round.map((match) => {
      const getSide = (slot: Slot, index: number) =>
        (match.round > 1 && previous[match.matchNumber * 2 + index]) || {
          playerId: match[slot],
          isEmpty: match[slot] === null,
        };
      const one = getSide("playerOneId", 0);
      const two = getSide("playerTwoId", 1);

      let winnerId = match.winnerId;
      if (one.isEmpty) winnerId = two.playerId;
      else if (two.isEmpty) winnerId = one.playerId;
      return {
        match: {
          ...match,
          playerOneId: one.playerId,
          playerTwoId: two.playerId,
          winnerId,
        },
        isEmpty: one.isEmpty && two.isEmpty,
      };
    });
    previous = settled.map(({ match, isEmpty }) => ({
      playerId: match.winnerId,
      isEmpty,
    }));
    return settled.map(({ match }) => match);
  });
};

export const isReadyToPlay = (match: BracketMatch) =>
  match.playerOneId !== null &&
  match.playerTwoId !== null &&
  match.winnerId === null;

/**
 * The match whose winner was recorded last, walkovers excluded. A match row
 * doesn't change after its winner is recorded, so updatedAt is that moment.
 */
export const getLatestResult = <
  T extends BracketMatch & { updatedAt: string | Date },
>(
  matches: T[],
): T | undefined =>
  matches
    .filter(
      ({ playerOneId, playerTwoId, winnerId }) =>
        playerOneId !== null && playerTwoId !== null && winnerId !== null,
    )
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt))[0];

export const getRoundName = (round: number, roundCount: number) => {
  const names = ["Finaali", "Välierät", "Puolivälierät"];
  return names[roundCount - round] ?? `Kierros ${round}`;
};
