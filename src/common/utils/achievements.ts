import type { PlayerStats } from "@common/types";

const LEVEL_XP_THRESHOLDS = [
  0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700,
];

const LEVEL_TITLES = [
  "Aloittelija",
  "Harrastaja",
  "Haastaja",
  "Veteraani",
  "Legenda",
];

const XP_PER_GAME = 10;
const XP_PER_WIN = 5;
const XP_PER_LEVEL_AFTER_TEN = 500;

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
export type BadgeRarity = "Bronze" | "Silver" | "Gold" | "Legendary";

interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  metric: BadgeMetric;
  target: number;
  rarity: BadgeRarity;
  icon: string;
}

const BADGES: BadgeDefinition[] = [
  {
    id: "first-game",
    name: "Eka peli",
    description: "Pelaa ensimmäinen pelisi.",
    metric: "games",
    target: 1,
    rarity: "Bronze",
    icon: "🎱",
  },
  {
    id: "first-win",
    name: "Eka voitto",
    description: "Voita ensimmäinen pelisi.",
    metric: "wins",
    target: 1,
    rarity: "Bronze",
    icon: "🏅",
  },
  {
    id: "ten-games",
    name: "Vakiokasvo",
    description: "Pelaa 10 peliä.",
    metric: "games",
    target: 10,
    rarity: "Silver",
    icon: "🎯",
  },
  {
    id: "five-win-streak",
    name: "Voittoputki",
    description: "Voita viisi peliä peräkkäin.",
    metric: "winStreak",
    target: 5,
    rarity: "Gold",
    icon: "🔥",
  },
  {
    id: "fifty-games",
    name: "Pöydän legenda",
    description: "Pelaa 50 peliä.",
    metric: "games",
    target: 50,
    rarity: "Legendary",
    icon: "👑",
  },
  {
    id: "hundred-games",
    name: "Satasen kerho",
    description: "Pelaa 100 peliä.",
    metric: "games",
    target: 100,
    rarity: "Legendary",
    icon: "💯",
  },
  {
    id: "five-hundred-games",
    name: "Pöytäkonkari",
    description: "Pelaa 500 peliä.",
    metric: "games",
    target: 500,
    rarity: "Legendary",
    icon: "🎱",
  },
  {
    id: "thousand-games",
    name: "Tuhannen pelin legenda",
    description: "Pelaa 1 000 peliä.",
    metric: "games",
    target: 1000,
    rarity: "Legendary",
    icon: "🏆",
  },
  {
    id: "five-hundred-wins",
    name: "Voittojen valtias",
    description: "Voita 500 peliä.",
    metric: "wins",
    target: 500,
    rarity: "Legendary",
    icon: "🥇",
  },
  {
    id: "seasonal-top-10",
    name: "Kauden top 10",
    description: "Nouse kuluvan kauden top 10 -sijoille.",
    metric: "seasonTopTen",
    target: 1,
    rarity: "Gold",
    icon: "🌟",
  },
  {
    id: "vesiviikko-first",
    name: "Vesiviikko #1",
    description: "Sijoitu Vesiviikon bilisturnauksessa ensimmäiseksi.",
    metric: "manual",
    target: 1,
    rarity: "Legendary",
    icon: "🥇",
  },
  {
    id: "vesiviikko-second",
    name: "Vesiviikko #2",
    description: "Sijoitu Vesiviikon bilisturnauksessa toiseksi.",
    metric: "manual",
    target: 1,
    rarity: "Gold",
    icon: "🥈",
  },
  {
    id: "vesiviikko-third",
    name: "Vesiviikko #3",
    description: "Sijoitu Vesiviikon bilisturnauksessa kolmanneksi.",
    metric: "manual",
    target: 1,
    rarity: "Silver",
    icon: "🥉",
  },
  {
    id: "ten-opponents",
    name: "Monipuolinen",
    description: "Pelaa 10 eri vastustajaa vastaan.",
    metric: "uniqueOpponents",
    target: 10,
    rarity: "Silver",
    icon: "🧭",
  },
  {
    id: "fifty-opponents",
    name: "Kaikkien kaveri",
    description: "Pelaa 50 eri vastustajaa vastaan.",
    metric: "uniqueOpponents",
    target: 50,
    rarity: "Gold",
    icon: "🤝",
  },
  {
    id: "hundred-opponents",
    name: "Pöydän tuntija",
    description: "Pelaa 100 eri vastustajaa vastaan.",
    metric: "uniqueOpponents",
    target: 100,
    rarity: "Legendary",
    icon: "🌍",
  },
  {
    id: "rivalry-ten",
    name: "Vakiovastustaja",
    description: "Pelaa saman vastustajan kanssa 10 peliä.",
    metric: "rivalryGames",
    target: 10,
    rarity: "Silver",
    icon: "⚔️",
  },
  {
    id: "rivalry-twenty-five",
    name: "Ikirivalit",
    description: "Pelaa saman vastustajan kanssa 25 peliä.",
    metric: "rivalryGames",
    target: 25,
    rarity: "Gold",
    icon: "🛡️",
  },
  {
    id: "rival-tamer-five",
    name: "Rivalin kesyttäjä",
    description: "Voita sama vastustaja viisi kertaa.",
    metric: "rivalryWins",
    target: 5,
    rarity: "Gold",
    icon: "🐉",
  },
];

export interface PlayerBadge extends BadgeDefinition {
  progress: number;
  unlocked: boolean;
}

export interface PlayerProgress {
  xp: number;
  level: number;
  levelTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressToNextLevel: number;
  badges: PlayerBadge[];
}

const getLevelProgress = (xp: number) => {
  let levelIndex = 0;
  for (let index = 1; index < LEVEL_XP_THRESHOLDS.length; index += 1) {
    const threshold = LEVEL_XP_THRESHOLDS[index];
    if (threshold === undefined || xp < threshold) break;
    levelIndex = index;
  }

  const isAboveLevelTen = levelIndex === LEVEL_XP_THRESHOLDS.length - 1;
  const currentThreshold = LEVEL_XP_THRESHOLDS[levelIndex] ?? 0;
  const nextThreshold =
    LEVEL_XP_THRESHOLDS[levelIndex + 1] ??
    currentThreshold + XP_PER_LEVEL_AFTER_TEN;
  const level = isAboveLevelTen
    ? LEVEL_XP_THRESHOLDS.length +
      Math.floor((xp - currentThreshold) / XP_PER_LEVEL_AFTER_TEN)
    : levelIndex + 1;
  const currentLevelXp = isAboveLevelTen
    ? currentThreshold +
      (level - LEVEL_XP_THRESHOLDS.length) * XP_PER_LEVEL_AFTER_TEN
    : currentThreshold;
  const nextLevelXp = isAboveLevelTen
    ? currentLevelXp + XP_PER_LEVEL_AFTER_TEN
    : nextThreshold;

  return {
    level,
    currentLevelXp,
    nextLevelXp,
    progressToNextLevel: Math.round(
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

  return {
    xp,
    ...levelProgress,
    levelTitle:
      LEVEL_TITLES[
        Math.min(levelProgress.level - 1, LEVEL_TITLES.length - 1)
      ] ?? "Legenda",
    badges: BADGES.map((badge) => {
      const unlockedManually = options.awardedBadgeIds.includes(badge.id);
      const metricProgress = metrics[badge.metric];
      const progress =
        badge.metric === "manual"
          ? Number(unlockedManually)
          : metricProgress;
      return {
        ...badge,
        progress: Math.min(progress, badge.target),
        unlocked:
          badge.metric === "manual"
            ? unlockedManually
            : progress >= badge.target,
      };
    }),
  };
};

const getBadgeDefinition = (badgeId: string) =>
  BADGES.find((badge) => badge.id === badgeId);

export { getPlayerProgress, getBadgeDefinition, MANUAL_BADGE_IDS };
export type { ManualBadgeId };
