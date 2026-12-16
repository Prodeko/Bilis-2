import type { PlayerStats } from "@common/types";

// Tupsuun asti taso nousee helposti, sen jälkeen nousu jyrkkenee
const TUPSU_LEVEL = 10;

// Nimi vaihtuu, kun pelaaja saavuttaa tason. Raidallisia palloja on sarjassa
// seitsemän, joten jokaisella nimellä on oman pallonsa väri.
const LEVEL_TITLES = [
  { fromLevel: 1, title: "Fuksi", color: 1 },
  { fromLevel: 4, title: "Maisterifuksi", color: 2 },
  { fromLevel: 7, title: "Tupsufuksi", color: 3 },
  { fromLevel: TUPSU_LEVEL, title: "Tupsu", color: 4 },
  { fromLevel: 15, title: "Tripsu", color: 5 },
  { fromLevel: 20, title: "Fabu", color: 6 },
  { fromLevel: 25, title: "Alumni", color: 7 },
];

const XP_PER_GAME = 10;
const XP_PER_WIN = 5;
// Paljonko seuraava taso maksaa edellistä enemmän
const COST_STEP_BEFORE_TUPSU = 50;
const COST_STEP_AFTER_TUPSU = 100;

const MANUAL_BADGE_IDS = [
  "vesiviikko-first",
  "vesiviikko-second",
  "vesiviikko-third",
] as const;
type ManualBadgeId = (typeof MANUAL_BADGE_IDS)[number];

type BadgeMetric =
  | "games"
  | "wins"
  | "winStreak"
  | "seasonTopTen"
  | "uniqueOpponents"
  | "rivalryGames"
  | "rivalryWins"
  | "manual";

interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  target: number;
}

// Yksi pallo profiilissa. Pallo päivittyy, kun pelaaja saavuttaa uuden tason.
interface BadgeTrackDefinition {
  id: string;
  name: string;
  metric: BadgeMetric;
  // Helpoimmasta vaikeimpaan
  tiers: BadgeDefinition[];
  // Mitä seuraavaan tasoon vielä tarvitaan
  describeNext: (value: number, next: BadgeDefinition) => string;
}

const remaining =
  (unit: string, units: string) =>
  (value: number, { target }: BadgeDefinition) =>
    `Vielä ${target - value} ${target - value === 1 ? unit : units}`;

const BADGE_TRACKS: BadgeTrackDefinition[] = [
  {
    id: "games",
    name: "Pelit",
    metric: "games",
    describeNext: remaining("peli", "peliä"),
    tiers: [
      {
        id: "first-game",
        name: "Eka peli",
        description: "Pelaa ensimmäinen pelisi.",
        target: 1,
      },
      {
        id: "ten-games",
        name: "Vakiokasvo",
        description: "Pelaa 10 peliä.",
        target: 10,
      },
      {
        id: "fifty-games",
        name: "Pöydän legenda",
        description: "Pelaa 50 peliä.",
        target: 50,
      },
      {
        id: "hundred-games",
        name: "Satasen kerho",
        description: "Pelaa 100 peliä.",
        target: 100,
      },
      {
        id: "two-fifty-games",
        name: "Kantapelaaja",
        description: "Pelaa 250 peliä.",
        target: 250,
      },
      {
        id: "five-hundred-games",
        name: "Pöytäkonkari",
        description: "Pelaa 500 peliä.",
        target: 500,
      },
      {
        id: "thousand-games",
        name: "Tuhannen pelin legenda",
        description: "Pelaa 1 000 peliä.",
        target: 1000,
      },
      {
        id: "two-thousand-games",
        name: "Pöydän omistaja",
        description: "Pelaa 2 000 peliä.",
        target: 2000,
      },
    ],
  },
  {
    id: "wins",
    name: "Voitot",
    metric: "wins",
    describeNext: remaining("voitto", "voittoa"),
    tiers: [
      {
        id: "first-win",
        name: "Eka voitto",
        description: "Voita ensimmäinen pelisi.",
        target: 1,
      },
      {
        id: "ten-wins",
        name: "Voiton maku",
        description: "Voita 10 peliä.",
        target: 10,
      },
      {
        id: "fifty-wins",
        name: "Voitonnälkä",
        description: "Voita 50 peliä.",
        target: 50,
      },
      {
        id: "hundred-wins",
        name: "Sata voittoa",
        description: "Voita 100 peliä.",
        target: 100,
      },
      {
        id: "two-fifty-wins",
        name: "Pöydän mestari",
        description: "Voita 250 peliä.",
        target: 250,
      },
      {
        id: "five-hundred-wins",
        name: "Voittojen valtias",
        description: "Voita 500 peliä.",
        target: 500,
      },
      {
        id: "thousand-wins",
        name: "Tuhannen voiton mestari",
        description: "Voita 1 000 peliä.",
        target: 1000,
      },
    ],
  },
  {
    id: "win-streak",
    name: "Voittoputki",
    metric: "winStreak",
    describeNext: (value, { target }) => `${value} / ${target} putkeen`,
    tiers: [
      {
        id: "three-win-streak",
        name: "Hyvä vire",
        description: "Voita kolme peliä peräkkäin.",
        target: 3,
      },
      {
        id: "five-win-streak",
        name: "Voittoputki",
        description: "Voita viisi peliä peräkkäin.",
        target: 5,
      },
      {
        id: "ten-win-streak",
        name: "Pysäyttämätön",
        description: "Voita 10 peliä peräkkäin.",
        target: 10,
      },
      {
        id: "fifteen-win-streak",
        name: "Voittamaton",
        description: "Voita 15 peliä peräkkäin.",
        target: 15,
      },
    ],
  },
  {
    id: "opponents",
    name: "Vastustajat",
    metric: "uniqueOpponents",
    describeNext: remaining("vastustaja", "vastustajaa"),
    tiers: [
      {
        id: "ten-opponents",
        name: "Monipuolinen",
        description: "Pelaa 10 eri vastustajaa vastaan.",
        target: 10,
      },
      {
        id: "fifty-opponents",
        name: "Kaikkien kaveri",
        description: "Pelaa 50 eri vastustajaa vastaan.",
        target: 50,
      },
      {
        id: "hundred-opponents",
        name: "Pöydän tuntija",
        description: "Pelaa 100 eri vastustajaa vastaan.",
        target: 100,
      },
    ],
  },
  {
    id: "rivalry-games",
    name: "Rivaalipelit",
    metric: "rivalryGames",
    describeNext: remaining("peli", "peliä"),
    tiers: [
      {
        id: "rivalry-ten",
        name: "Vakiovastustaja",
        description: "Pelaa saman vastustajan kanssa 10 peliä.",
        target: 10,
      },
      {
        id: "rivalry-twenty-five",
        name: "Ikirivalit",
        description: "Pelaa saman vastustajan kanssa 25 peliä.",
        target: 25,
      },
    ],
  },
  {
    id: "rivalry-wins",
    name: "Rivaalivoitot",
    metric: "rivalryWins",
    describeNext: remaining("voitto", "voittoa"),
    tiers: [
      {
        id: "rival-tamer-five",
        name: "Rivalin kesyttäjä",
        description: "Voita sama vastustaja viisi kertaa.",
        target: 5,
      },
      {
        id: "rival-tamer-ten",
        name: "Rivalin kauhu",
        description: "Voita sama vastustaja 10 kertaa.",
        target: 10,
      },
      {
        id: "rival-tamer-twenty-five",
        name: "Rivalin painajainen",
        description: "Voita sama vastustaja 25 kertaa.",
        target: 25,
      },
    ],
  },
  {
    id: "season",
    name: "Kausi",
    metric: "seasonTopTen",
    describeNext: () => "Nouse top 10:een",
    tiers: [
      {
        id: "seasonal-top-10",
        name: "Kauden top 10",
        description: "Nouse kuluvan kauden top 10 -sijoille.",
        target: 1,
      },
    ],
  },
  {
    id: "vesiviikko",
    name: "Vesiviikko",
    metric: "manual",
    describeNext: (_value, next) =>
      `Seuraava: ${next.name.replace("Vesiviikko ", "sija ")}`,
    tiers: [
      {
        id: "vesiviikko-third",
        name: "Vesiviikko #3",
        description: "Sijoitu Vesiviikon bilisturnauksessa kolmanneksi.",
        target: 1,
      },
      {
        id: "vesiviikko-second",
        name: "Vesiviikko #2",
        description: "Sijoitu Vesiviikon bilisturnauksessa toiseksi.",
        target: 1,
      },
      {
        id: "vesiviikko-first",
        name: "Vesiviikko #1",
        description: "Sijoitu Vesiviikon bilisturnauksessa ensimmäiseksi.",
        target: 1,
      },
    ],
  },
];

export interface PlayerBadge extends BadgeDefinition {
  unlocked: boolean;
}

export interface PlayerBadgeTrack {
  id: string;
  name: string;
  tiers: PlayerBadge[];
  // Korkein saavutettu taso, null kun sarjasta ei ole vielä mitään
  current: PlayerBadge | null;
  next: PlayerBadge | null;
  nextText: string | null;
  // Matka nykyisestä tasosta seuraavaan, 0–100
  progressToNext: number;
  ball: number;
}

const EIGHT_BALL = 8;

// Tason numero on pallon numero, ja sarjan viimeinen taso on kasipallo
const getBallNumber = (level: number, tierCount: number) =>
  level === tierCount ? EIGHT_BALL : level;

export interface PlayerProgress {
  xp: number;
  level: number;
  levelTitle: string;
  levelColor: number;
  nextLevelColor: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressToNextLevel: number;
  badges: PlayerBadge[];
  badgeTracks: PlayerBadgeTrack[];
}

// XP, joka tarvitaan tasolta seuraavalle
const getLevelCost = (level: number) =>
  COST_STEP_BEFORE_TUPSU * Math.min(level, TUPSU_LEVEL) +
  COST_STEP_AFTER_TUPSU * Math.max(level - TUPSU_LEVEL, 0);

const getLevelTitle = (level: number) =>
  LEVEL_TITLES.filter(({ fromLevel }) => level >= fromLevel).at(-1) ?? {
    title: "",
    color: 0,
  };

const getLevelProgress = (xp: number) => {
  let level = 1;
  let currentLevelXp = 0;
  while (xp >= currentLevelXp + getLevelCost(level)) {
    currentLevelXp += getLevelCost(level);
    level += 1;
  }
  const nextLevelXp = currentLevelXp + getLevelCost(level);
  const { title, color } = getLevelTitle(level);

  return {
    level,
    levelTitle: title,
    levelColor: color,
    nextLevelColor: getLevelTitle(level + 1).color,
    currentLevelXp,
    nextLevelXp,
    // Alaspäin, ettei palkki näytä täydeltä ennen tason nousua
    progressToNextLevel: Math.floor(
      ((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100,
    ),
  };
};

const getPlayerProgress = (
  stats: Pick<
    PlayerStats,
    | "totalGames"
    | "wonGames"
    | "longestWinStreak"
    | "uniqueOpponents"
    | "mostGamesAgainstOneOpponent"
    | "mostWinsAgainstOneOpponent"
  >,
  options: { seasonTopTen: boolean; awardedBadgeIds: string[] },
): PlayerProgress => {
  const xp = stats.totalGames * XP_PER_GAME + stats.wonGames * XP_PER_WIN;
  const levelProgress = getLevelProgress(xp);
  const metrics: Record<BadgeMetric, number> = {
    games: stats.totalGames,
    wins: stats.wonGames,
    winStreak: stats.longestWinStreak,
    seasonTopTen: options.seasonTopTen ? 1 : 0,
    uniqueOpponents: stats.uniqueOpponents,
    rivalryGames: stats.mostGamesAgainstOneOpponent,
    rivalryWins: stats.mostWinsAgainstOneOpponent,
    manual: 0,
  };

  const badgeTracks = BADGE_TRACKS.map(
    ({ id, name, metric, tiers, describeNext }): PlayerBadgeTrack => {
      const value = metrics[metric];
      const badges = tiers.map((tier) => ({
        ...tier,
        unlocked:
          metric === "manual"
            ? options.awardedBadgeIds.includes(tier.id)
            : value >= tier.target,
      }));
      const level =
        badges.map(({ unlocked }) => unlocked).lastIndexOf(true) + 1;
      const current = badges[level - 1] ?? null;
      const next = badges[level] ?? null;
      const start = current?.target ?? 0;
      return {
        id,
        name,
        tiers: badges,
        current,
        next,
        nextText: next && describeNext(value, next),
        progressToNext:
          next && next.target > start
            ? Math.round(((value - start) / (next.target - start)) * 100)
            : 0,
        ball: getBallNumber(level, tiers.length),
      };
    },
  );

  return {
    xp,
    ...levelProgress,
    badges: badgeTracks.flatMap(({ tiers }) => tiers),
    badgeTracks,
  };
};

const getBadgeDefinition = (badgeId: string) =>
  BADGE_TRACKS.flatMap(({ tiers }) => tiers).find(
    (badge) => badge.id === badgeId,
  );

const findTrackByBadge = (tracks: PlayerBadgeTrack[], badgeId: string) =>
  tracks.find(({ tiers }) => tiers.some(({ id }) => id === badgeId));

export {
  findTrackByBadge,
  getPlayerProgress,
  getBadgeDefinition,
  MANUAL_BADGE_IDS,
};
export type { ManualBadgeId };
