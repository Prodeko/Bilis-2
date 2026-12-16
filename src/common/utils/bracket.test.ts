import {
  type BracketMatch,
  createEmptyBracket,
  getLatestResult,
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

  test("undoing a result also clears the walkovers it led to", () => {
    // Pelaaja 1 tai 2 pääsee finaaliin ilman vastustajaa
    const started = settleBracket(bracket([1, 2, null, null]));
    const played = win(started, 0, 1);
    expect(final(played)?.winnerId).toBe(1);

    const undone = settleBracket(
      played.map((match) =>
        match.id === 0 ? { ...match, winnerId: null } : match,
      ),
    );
    expect(undone).toEqual(started);
  });

  test("the latest result ignores walkovers and unplayed matches", () => {
    const match = { round: 1, matchNumber: 0, playerOneId: 1, playerTwoId: 2 };
    const matches = [
      { ...match, id: 1, winnerId: 1, updatedAt: "2026-12-16T10:00:00Z" },
      { ...match, id: 2, winnerId: 2, updatedAt: "2026-12-16T11:00:00Z" },
      { ...match, id: 3, winnerId: null, updatedAt: "2026-12-16T12:00:00Z" },
      {
        ...match,
        id: 4,
        playerTwoId: null,
        winnerId: 1,
        updatedAt: "2026-12-16T13:00:00Z",
      },
    ];
    expect(getLatestResult(matches)?.id).toBe(2);
    expect(getLatestResult([])).toBeUndefined();
  });
});
