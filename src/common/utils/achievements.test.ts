import {
  type AchievementStats,
  getLevelProgress,
  getPlayerProgress,
} from "./achievements";

const noStats: AchievementStats = {
  totalGames: 0,
  wonGames: 0,
  longestWinStreak: 0,
  uniqueOpponents: 0,
  mostGamesAgainstOneOpponent: 0,
  mostWinsAgainstOneOpponent: 0,
  underTableWins: 0,
  giantWins: 0,
  peakFargo: 400,
  nineBallWins: 0,
  mostGamesInDay: 0,
  longestWeekStreak: 0,
  firstOfDay: 0,
  firstOfWeek: 0,
  firstOfMonth: 0,
  firstOfYear: 0,
  lastOfDay: 0,
  lastOfWeek: 0,
  lastOfMonth: 0,
  lastOfYear: 0,
  tournamentWins: 0,
  streakBonusWins: 0,
};

const getTrack = (
  id: string,
  stats: Partial<typeof noStats> = {},
  awardedBadgeIds: string[] = [],
  seasonRank: number | null = null,
) =>
  getPlayerProgress(
    { ...noStats, ...stats },
    { seasonRank, awardedBadgeIds },
  ).badgeTracks.find((track) => track.id === id);

describe("badge tracks", () => {
  test("badge ids are unique", () => {
    const ids = getPlayerProgress(noStats, {
      seasonRank: null,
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
    expect(getTrack("games", { totalGames: 1500 })).toMatchObject({
      current: { id: "fifteen-hundred-games" },
      next: null,
      nextText: null,
      ball: 8,
    });
  });

  test("every track fits the pool balls", () => {
    const { badges, badgeTracks } = getPlayerProgress(noStats, {
      seasonRank: null,
      awardedBadgeIds: [],
    });
    expect(badgeTracks).toHaveLength(16);
    expect(badges.some(({ unlocked }) => unlocked)).toBe(false);
    for (const { id, tiers } of badgeTracks) {
      // Kauden sijoituksissa pienempi on vaikeampi
      const targets = tiers.map(({ target }) =>
        id === "season" ? -target : target,
      );
      expect(targets).toEqual([...targets].sort((a, b) => a - b));
      expect(tiers.length).toBeLessThanOrEqual(8);
    }
  });

  test("the first game of a month does not unlock the first of a week", () => {
    const track = getTrack("guild-room-first", {
      firstOfDay: 2,
      firstOfMonth: 1,
    });
    expect(track?.tiers.map(({ unlocked }) => unlocked)).toEqual([
      true,
      false,
      true,
      false,
    ]);
    expect(track).toMatchObject({
      current: { id: "first-game-of-month" },
      nextText: "Seuraava: vuoden eka",
      progressToNext: 0,
      ball: 3,
    });
  });

  test.each([
    ["under-table", { underTableWins: 3 }, "three-under-table"],
    ["giant-slayer", { giantWins: 5 }, "five-giants"],
    ["peak-fargo", { peakFargo: 500 }, "fargo-500"],
    ["nine-ball", { nineBallWins: 1 }, "first-nine-ball-win"],
    ["marathon", { mostGamesInDay: 10 }, "ten-games-in-day"],
    ["week-streak", { longestWeekStreak: 4 }, "four-week-streak"],
    ["opponents", { uniqueOpponents: 150 }, "one-fifty-opponents"],
    ["tournaments", { tournamentWins: 2 }, "two-tournament-wins"],
  ])("%s reads its own number", (id, stats, badgeId) => {
    expect(getTrack(id, stats)?.current?.id).toBe(badgeId);
  });

  test("Fargo progress starts from the default Fargo", () => {
    expect(getTrack("peak-fargo")).toMatchObject({
      progressToNext: 0,
      nextText: "Vielä 50 Fargoa",
    });
    expect(getTrack("peak-fargo", { peakFargo: 449.6 })).toMatchObject({
      current: null,
      nextText: "Vielä 1 Fargoa",
    });
  });

  test("a better tournament placing counts without the lower ones", () => {
    const track = getTrack("tournaments", {}, ["vesiviikko-second"]);
    expect(track).toMatchObject({
      current: { id: "vesiviikko-second" },
      nextText: "Vielä 1 voitto",
      ball: 2,
    });
    expect(track?.tiers[0]?.unlocked).toBe(false);
  });

  test("winning a tournament is the same as the awarded first place", () => {
    const won = getTrack("tournaments", { tournamentWins: 1 });
    const awarded = getTrack("tournaments", {}, ["vesiviikko-first"]);
    expect(won).toMatchObject({
      current: { id: "vesiviikko-first" },
      nextText: "Vielä 1 voitto",
    });
    expect(awarded).toEqual(won);
    expect(
      getTrack("tournaments", { tournamentWins: 1 }, ["vesiviikko-first"]),
    ).toEqual(won);
  });

  test.each([
    [null, undefined, "Nouse top 50:een"],
    [51, undefined, "Sija 51, seuraava top 50"],
    [50, "seasonal-top-50", "Sija 50, seuraava top 25"],
    [25, "seasonal-top-25", "Sija 25, seuraava top 10"],
    [10, "seasonal-top-10", "Sija 10, seuraava top 3"],
    [4, "seasonal-top-10", "Sija 4, seuraava top 3"],
    [3, "seasonal-top-3", null],
    [1, "seasonal-top-3", null],
  ])("season rank %s", (rank, badgeId, nextText) => {
    const track = getTrack("season", {}, [], rank);
    expect(track?.current?.id).toBe(badgeId);
    expect(track?.nextText).toBe(nextText);
  });

  test("season progress runs from the reached rank to the next one", () => {
    expect(getTrack("season", {}, [], 40)?.progressToNext).toBe(40);
    expect(getTrack("season", {}, [], 60)?.progressToNext).toBe(0);
    expect(getTrack("season")?.progressToNext).toBe(0);
  });

  test("placings are not unlocked without an award", () => {
    expect(getTrack("tournaments")).toMatchObject({
      current: null,
      nextText: "Seuraava: sija #3",
    });
  });
});

describe("player level", () => {
  test("starts from level 1", () => {
    expect(getLevelProgress(0)).toMatchObject({
      level: 1,
      levelTitle: "Fuksi",
      nextLevelXp: 100,
      progressToNextLevel: 0,
    });
  });

  test("levels up exactly at the threshold", () => {
    expect(getLevelProgress(80)).toMatchObject({
      level: 1,
      progressToNextLevel: 80,
    });
    expect(getLevelProgress(100)).toMatchObject({
      level: 2,
      progressToNextLevel: 0,
    });
  });

  test("the next ball changes color with the title", () => {
    expect(getLevelProgress(4499)).toMatchObject({
      level: 9,
      levelColor: 3,
      nextLevelColor: 4,
    });
  });

  test.each([
    [599, 3, "Fuksi"],
    [600, 4, "Maisterifuksi"],
    [2100, 7, "Tupsufuksi"],
    [4500, 10, "Tupsu"],
    [11500, 15, "Tripsu"],
    [23500, 20, "Fabu"],
    [40500, 25, "Alumni"],
  ])("%i xp is level %i, %s", (xp, level, levelTitle) => {
    expect(getLevelProgress(xp)).toMatchObject({ level, levelTitle });
  });

  describe("xp", () => {
    const xpOf = (
      stats: Partial<typeof noStats>,
      seasonRank: number | null = null,
    ) =>
      getPlayerProgress(
        { ...noStats, ...stats },
        { seasonRank, awardedBadgeIds: [] },
      ).xpBreakdown;

    test("games, wins, under the table wins and streaks all count", () => {
      expect(
        xpOf({
          totalGames: 4,
          wonGames: 3,
          underTableWins: 1,
          streakBonusWins: 1,
        }),
      ).toMatchObject({
        games: 40,
        wins: 15,
        underTableWins: 50,
        winStreaks: 10,
      });
    });

    test("harder achievements give more xp", () => {
      // Eka peli on ensimmäinen taso, 10 peliä toinen
      expect(xpOf({ totalGames: 1 }).achievements).toBe(25);
      expect(xpOf({ totalGames: 10 }).achievements).toBe(25 + 50);
      // Sarjan viimeinen taso on kasipallo
      const all = xpOf({ totalGames: 1500 }).achievements;
      expect(all - xpOf({ totalGames: 1499 }).achievements).toBe(200);
    });

    test("the season rank gives no xp, so the level never drops", () => {
      expect(xpOf({}, 1).achievements).toBe(0);
    });

    test("the total is the sum of the parts", () => {
      const progress = getPlayerProgress(
        { ...noStats, totalGames: 30, wonGames: 20, underTableWins: 2 },
        { seasonRank: null, awardedBadgeIds: [] },
      );
      expect(progress.xp).toBe(
        Object.values(progress.xpBreakdown).reduce((a, b) => a + b, 0),
      );
    });
  });
});
