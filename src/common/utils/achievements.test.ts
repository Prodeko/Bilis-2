import { getPlayerProgress } from "./achievements";

const noStats = {
  totalGames: 0,
  wonGames: 0,
  longestWinStreak: 0,
  uniqueOpponents: 0,
  mostGamesAgainstOneOpponent: 0,
  mostWinsAgainstOneOpponent: 0,
};

const getTrack = (
  id: string,
  stats: Partial<typeof noStats> = {},
  awardedBadgeIds: string[] = [],
) =>
  getPlayerProgress(
    { ...noStats, ...stats },
    { seasonTopTen: false, awardedBadgeIds },
  ).badgeTracks.find((track) => track.id === id);

describe("badge tracks", () => {
  test("badge ids are unique", () => {
    const ids = getPlayerProgress(noStats, {
      seasonTopTen: false,
      awardedBadgeIds: [],
    }).badges.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("starts without a level", () => {
    expect(getTrack("wins")).toMatchObject({
      current: null,
      ball: 0,
      nextText: "Vielä 1 voitto",
      progressToNext: 0,
    });
  });

  test("shows the highest level and the distance to the next one", () => {
    expect(getTrack("wins", { wonGames: 109 })).toMatchObject({
      current: { id: "hundred-wins" },
      next: { id: "two-fifty-wins" },
      ball: 4,
      nextText: "Vielä 141 voittoa",
      progressToNext: 6,
    });
  });

  test("levels up exactly at the target", () => {
    expect(getTrack("games", { totalGames: 9 })?.ball).toBe(1);
    expect(getTrack("games", { totalGames: 10 })?.ball).toBe(2);
  });

  test("the last level is the eight ball", () => {
    expect(getTrack("games", { totalGames: 2100 })).toMatchObject({
      current: { id: "two-thousand-games" },
      next: null,
      nextText: null,
      ball: 8,
    });
  });

  test("a better tournament placing counts without the lower ones", () => {
    const track = getTrack("vesiviikko", {}, ["vesiviikko-second"]);
    expect(track).toMatchObject({
      current: { id: "vesiviikko-second" },
      nextText: "Seuraava: sija #1",
      ball: 2,
    });
    expect(track?.tiers[0]?.unlocked).toBe(false);
  });
});

describe("player level", () => {
  const getLevel = (totalGames: number, wonGames: number) =>
    getPlayerProgress(
      { ...noStats, totalGames, wonGames },
      { seasonTopTen: false, awardedBadgeIds: [] },
    );

  test("starts from level 1", () => {
    expect(getLevel(0, 0)).toMatchObject({
      level: 1,
      levelTitle: "Fuksi",
      nextLevelXp: 50,
      progressToNextLevel: 0,
    });
  });

  test("levels up exactly at the threshold", () => {
    expect(getLevel(4, 0)).toMatchObject({ level: 1, progressToNextLevel: 80 });
    expect(getLevel(5, 0)).toMatchObject({ level: 2, progressToNextLevel: 0 });
  });

  test("the next ball changes color with the title", () => {
    expect(getLevel(178, 89)).toMatchObject({
      level: 9,
      levelColor: 3,
      nextLevelColor: 4,
    });
  });

  // Puolet peleistä voitettu
  test.each([
    [22, 3, "Fuksi"],
    [24, 4, "Maisterifuksi"],
    [84, 7, "Tupsufuksi"],
    [178, 9, "Tupsufuksi"],
    [180, 10, "Tupsu"],
    [460, 15, "Tripsu"],
    [940, 20, "Fabu"],
    [1620, 25, "Alumni"],
    [10000, 55, "Alumni"],
  ])("%i games is level %i, %s", (games, level, levelTitle) => {
    expect(getLevel(games, games / 2)).toMatchObject({ level, levelTitle });
  });
});
