import {
  type BracketMatch,
  createEmptyBracket,
  groupByRound,
  settleBracket,
} from "./bracket";

const bracket = (players: (number | null)[]): BracketMatch[] =>
  createEmptyBracket(players.length).map((position, id) => ({
    ...position,
    id,
    playerOneId:
      position.round === 1 ? players[position.matchNumber * 2] : null,
    playerTwoId:
      position.round === 1 ? players[position.matchNumber * 2 + 1] : null,
    winnerId: null,
  }));

const win = (matches: BracketMatch[], id: number, winnerId: number) =>
  settleBracket(
    matches.map((match) => (match.id === id ? { ...match, winnerId } : match)),
  );

const final = (matches: BracketMatch[]) => matches[matches.length - 1];

describe("bracket", () => {
  test("has half the matches on each round", () => {
    const rounds = groupByRound(bracket(Array(32).fill(null)));
    expect(rounds.map((round) => round.length)).toEqual([16, 8, 4, 2, 1]);
  });

  test("a full bracket has no walkovers", () => {
    const matches = settleBracket(bracket([1, 2, 3, 4]));
    expect(matches.every((match) => match.winnerId === null)).toBe(true);
  });

  test("winners move to their side of the next match", () => {
    const matches = win(win(bracket([1, 2, 3, 4]), 1, 4), 0, 1);
    expect(final(matches)).toMatchObject({
      playerOneId: 1,
      playerTwoId: 4,
      winnerId: null,
    });
    expect(final(win(matches, 2, 4)).winnerId).toBe(4);
  });

  test("a player without an opponent gets a walkover for one round", () => {
    const matches = settleBracket(bracket([1, null, 3, 4]));
    expect(matches[0].winnerId).toBe(1);
    expect(final(matches)).toMatchObject({ playerOneId: 1, winnerId: null });
  });

  test("an empty half gives walkovers until a real opponent", () => {
    const matches = settleBracket(
      bracket([null, 1, null, null, null, null, 7, null]),
    );
    expect(final(matches)).toMatchObject({
      playerOneId: 1,
      playerTwoId: 7,
      winnerId: null,
    });
  });

  test("settling again changes nothing", () => {
    const matches = win(bracket([1, 2, 3, null, 5, 6, null, null]), 0, 2);
    expect(settleBracket(matches)).toEqual(matches);
  });
});
