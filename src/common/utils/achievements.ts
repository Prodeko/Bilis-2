import type { PlayerStats } from "@common/types";
import { DEFAULT_ELO } from "@common/utils/constants";

// Näin paljon parempi vastustaja on Fargoltaan "jättiläinen"
export const GIANT_FARGO_GAP = 100;

// Montako kertaa pelaaja on pelannut jakson ensimmäisen tai viimeisen pelin
export interface PeriodStats {
  firstOfDay: number;
  firstOfWeek: number;
  firstOfMonth: number;
  firstOfYear: number;
  lastOfDay: number;
  lastOfWeek: number;
  lastOfMonth: number;
  lastOfYear: number;
}

export interface ExtraAchievementStats extends PeriodStats {
  underTableWins: number;
  giantWins: number;
  peakFargo: number;
  nineBallWins: number;
  mostGamesInDay: number;
  longestWeekStreak: number;
  tournamentWins: number;
  // Voitot, jotka olivat putken kolmas tai myöhempi voitto
  streakBonusWins: number;
}

export type AchievementStats = ExtraAchievementStats &
  Pick<
    PlayerStats,
    | "totalGames"
    | "wonGames"
    | "longestWinStreak"
    | "uniqueOpponents"
    | "mostGamesAgainstOneOpponent"
    | "mostWinsAgainstOneOpponent"
  >;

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
// Harvinainen, joten se palkitaan reilusti
const XP_PER_UNDER_TABLE_WIN = 50;
// Putken kolmannesta voitosta alkaen
const XP_PER_STREAK_WIN = 10;
const STREAK_BONUS_FROM = 3;
// Kertoimena tason pallon numero: ensimmäinen taso 25, kasipallo 200
const XP_PER_BADGE_BALL = 25;
// Kausisijoitus vaihtelee, eikä taso saa laskea sen mukana
const NO_XP_TRACK_IDS = ["season"];
// Paljonko seuraava taso maksaa edellistä enemmän. Saavutukset, pohjat ja
// putket tuplaavat XP:n, joten tasot maksavat kaksi kertaa vanhan verran.
const COST_STEP_BEFORE_TUPSU = 100;
const COST_STEP_AFTER_TUPSU = 200;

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
  | "seasonRank"
  | "uniqueOpponents"
  | "rivalryGames"
  | "rivalryWins"
  | keyof ExtraAchievementStats;

interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  target: number;
  // Tason oma luku, jos se ei ole sama kuin sarjan. Silloin tason voi saada,
  // vaikka edellinen puuttuu: kuukauden eka peli ei aina ole viikon eka.
  metric?: BadgeMetric;
  // Sijoitus, jota ei voi laskea peleistä vaan joka myönnetään käsin
  manualOnly?: boolean;
}

// Yksi pallo profiilissa. Pallo päivittyy, kun pelaaja saavuttaa uuden tason.
interface BadgeTrackDefinition {
  id: string;
  name: string;
  metric: BadgeMetric;
  // Mistä luvusta pelaaja aloittaa, oletuksena nollasta
  startValue?: number;
  // Sijoituksissa pienempi luku on parempi
  lowerIsBetter?: boolean;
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
        id: "fifteen-hundred-games",
        name: "Pöydän omistaja",
        description: "Pelaa 1 500 peliä.",
        target: 1500,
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
        id: "twenty-five-opponents",
        name: "Seurapelaaja",
        description: "Pelaa 25 eri vastustajaa vastaan.",
        target: 25,
      },
      {
        id: "fifty-opponents",
        name: "Kaikkien kaveri",
        description: "Pelaa 50 eri vastustajaa vastaan.",
        target: 50,
      },
      {
        id: "seventy-five-opponents",
        name: "Verkostoituja",
        description: "Pelaa 75 eri vastustajaa vastaan.",
        target: 75,
      },
      {
        id: "hundred-opponents",
        name: "Pöydän tuntija",
        description: "Pelaa 100 eri vastustajaa vastaan.",
        target: 100,
      },
      {
        id: "one-fifty-opponents",
        name: "Koko killan tuttu",
        description: "Pelaa 150 eri vastustajaa vastaan.",
        target: 150,
      },
      {
        id: "two-hundred-opponents",
        name: "Elävä jäsenrekisteri",
        description: "Pelaa 200 eri vastustajaa vastaan.",
        target: 200,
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
    id: "under-table",
    name: "Pöydän alle",
    metric: "underTableWins",
    describeNext: remaining("voitto", "voittoa"),
    tiers: [
      {
        id: "first-under-table",
        name: "Konttausvuoro",
        description: "Voita peli niin, että vastustaja joutuu pöydän alle.",
        target: 1,
      },
      {
        id: "three-under-table",
        name: "Pöydänaluskutsu",
        description: "Lähetä vastustaja pöydän alle 3 kertaa.",
        target: 3,
      },
      {
        id: "ten-under-table",
        name: "Armoton",
        description: "Lähetä vastustaja pöydän alle 10 kertaa.",
        target: 10,
      },
      {
        id: "twenty-five-under-table",
        name: "Lattian valtias",
        description: "Lähetä vastustaja pöydän alle 25 kertaa.",
        target: 25,
      },
      {
        id: "fifty-under-table",
        name: "Pöydänalusen isäntä",
        description: "Lähetä vastustaja pöydän alle 50 kertaa.",
        target: 50,
      },
    ],
  },
  {
    id: "giant-slayer",
    name: "Jättiläisen kaataja",
    metric: "giantWins",
    describeNext: remaining("voitto", "voittoa"),
    tiers: [
      {
        id: "first-giant",
        name: "Yllättäjä",
        description: "Voita pelaaja, jonka Fargo on vähintään 100 korkeampi.",
        target: 1,
      },
      {
        id: "five-giants",
        name: "Altavastaaja",
        description:
          "Voita 5 kertaa pelaaja, jonka Fargo on vähintään 100 korkeampi.",
        target: 5,
      },
      {
        id: "ten-giants",
        name: "Suosikkien kauhu",
        description:
          "Voita 10 kertaa pelaaja, jonka Fargo on vähintään 100 korkeampi.",
        target: 10,
      },
      {
        id: "twenty-five-giants",
        name: "Jättiläisen kaataja",
        description:
          "Voita 25 kertaa pelaaja, jonka Fargo on vähintään 100 korkeampi.",
        target: 25,
      },
      {
        id: "fifty-giants",
        name: "Daavid",
        description:
          "Voita 50 kertaa pelaaja, jonka Fargo on vähintään 100 korkeampi.",
        target: 50,
      },
    ],
  },
  {
    id: "peak-fargo",
    name: "Fargo-huippu",
    metric: "peakFargo",
    startValue: DEFAULT_ELO,
    describeNext: (value, { target }) =>
      `Vielä ${Math.ceil(target - value)} Fargoa`,
    tiers: [
      {
        id: "fargo-450",
        name: "Nousukiito",
        description: "Nosta Fargosi 450:een.",
        target: 450,
      },
      {
        id: "fargo-500",
        name: "Viisisataa",
        description: "Nosta Fargosi 500:aan.",
        target: 500,
      },
      {
        id: "fargo-550",
        name: "Kova luu",
        description: "Nosta Fargosi 550:een.",
        target: 550,
      },
      {
        id: "fargo-600",
        name: "Kuusisataa",
        description: "Nosta Fargosi 600:aan.",
        target: 600,
      },
      {
        id: "fargo-650",
        name: "Huippuluokka",
        description: "Nosta Fargosi 650:een.",
        target: 650,
      },
      {
        id: "fargo-700",
        name: "Stratosfääri",
        description: "Nosta Fargosi 700:aan.",
        target: 700,
      },
    ],
  },
  {
    id: "nine-ball",
    name: "9-ball",
    metric: "nineBallWins",
    describeNext: remaining("voitto", "voittoa"),
    tiers: [
      {
        id: "first-nine-ball-win",
        name: "Ysin makuun",
        description: "Voita ensimmäinen 9-ball-pelisi.",
        target: 1,
      },
      {
        id: "five-nine-ball-wins",
        name: "Ysipallon ystävä",
        description: "Voita 5 peliä 9-ballia.",
        target: 5,
      },
      {
        id: "ten-nine-ball-wins",
        name: "Ysikerho",
        description: "Voita 10 peliä 9-ballia.",
        target: 10,
      },
      {
        id: "twenty-five-nine-ball-wins",
        name: "Ysin taitaja",
        description: "Voita 25 peliä 9-ballia.",
        target: 25,
      },
      {
        id: "fifty-nine-ball-wins",
        name: "Ysimestari",
        description: "Voita 50 peliä 9-ballia.",
        target: 50,
      },
      {
        id: "hundred-nine-ball-wins",
        name: "Ysien ysi",
        description: "Voita 100 peliä 9-ballia.",
        target: 100,
      },
    ],
  },
  {
    id: "marathon",
    name: "Maraton",
    metric: "mostGamesInDay",
    describeNext: (value, { target }) =>
      `Ennätys ${value} / ${target} päivässä`,
    tiers: [
      {
        id: "five-games-in-day",
        name: "Lämmittely",
        description: "Pelaa 5 peliä saman päivän aikana.",
        target: 5,
      },
      {
        id: "ten-games-in-day",
        name: "Luento jäi väliin",
        description: "Pelaa 10 peliä saman päivän aikana.",
        target: 10,
      },
      {
        id: "fifteen-games-in-day",
        name: "Koko ilta pöydässä",
        description: "Pelaa 15 peliä saman päivän aikana.",
        target: 15,
      },
      {
        id: "twenty-games-in-day",
        name: "Maraton",
        description: "Pelaa 20 peliä saman päivän aikana.",
        target: 20,
      },
      {
        id: "thirty-games-in-day",
        name: "Ultramaraton",
        description: "Pelaa 30 peliä saman päivän aikana.",
        target: 30,
      },
    ],
  },
  {
    id: "week-streak",
    name: "Vakkari",
    metric: "longestWeekStreak",
    describeNext: (value, { target }) => `Ennätys ${value} / ${target} viikkoa`,
    tiers: [
      {
        id: "two-week-streak",
        name: "Tuttu naama",
        description: "Pelaa kahtena viikkona peräkkäin.",
        target: 2,
      },
      {
        id: "four-week-streak",
        name: "Kuukausikortti",
        description: "Pelaa neljänä viikkona peräkkäin.",
        target: 4,
      },
      {
        id: "eight-week-streak",
        name: "Vakkari",
        description: "Pelaa 8 viikkona peräkkäin.",
        target: 8,
      },
      {
        id: "twelve-week-streak",
        name: "Koko periodi",
        description: "Pelaa 12 viikkona peräkkäin.",
        target: 12,
      },
      {
        id: "twenty-six-week-streak",
        name: "Kiltahuoneen kalusto",
        description: "Pelaa 26 viikkona peräkkäin.",
        target: 26,
      },
    ],
  },
  {
    id: "guild-room-first",
    name: "Kiltiksen eka",
    metric: "firstOfDay",
    describeNext: (_, next) => `Seuraava: ${next.name.toLowerCase()}`,
    tiers: [
      {
        id: "first-game-of-day",
        name: "Päivän eka",
        description: "Pelaa päivän ensimmäinen peli.",
        metric: "firstOfDay",
        target: 1,
      },
      {
        id: "first-game-of-week",
        name: "Viikon eka",
        description: "Pelaa viikon ensimmäinen peli.",
        metric: "firstOfWeek",
        target: 1,
      },
      {
        id: "first-game-of-month",
        name: "Kuukauden eka",
        description: "Pelaa kuukauden ensimmäinen peli.",
        metric: "firstOfMonth",
        target: 1,
      },
      {
        id: "first-game-of-year",
        name: "Vuoden eka",
        description: "Pelaa vuoden ensimmäinen peli.",
        metric: "firstOfYear",
        target: 1,
      },
    ],
  },
  {
    id: "guild-room-last",
    name: "Kiltiksen vika",
    metric: "lastOfDay",
    describeNext: (_, next) => `Seuraava: ${next.name.toLowerCase()}`,
    tiers: [
      {
        id: "last-game-of-day",
        name: "Päivän vika",
        description: "Pelaa päivän viimeinen peli. Ratkeaa, kun jakso on ohi.",
        metric: "lastOfDay",
        target: 1,
      },
      {
        id: "last-game-of-week",
        name: "Viikon vika",
        description: "Pelaa viikon viimeinen peli. Ratkeaa, kun jakso on ohi.",
        metric: "lastOfWeek",
        target: 1,
      },
      {
        id: "last-game-of-month",
        name: "Kuukauden vika",
        description:
          "Pelaa kuukauden viimeinen peli. Ratkeaa, kun jakso on ohi.",
        metric: "lastOfMonth",
        target: 1,
      },
      {
        id: "last-game-of-year",
        name: "Vuoden vika",
        description: "Pelaa vuoden viimeinen peli. Ratkeaa, kun jakso on ohi.",
        metric: "lastOfYear",
        target: 1,
      },
    ],
  },
  {
    id: "season",
    name: "Kausi",
    metric: "seasonRank",
    lowerIsBetter: true,
    describeNext: (rank, { target }) =>
      Number.isFinite(rank)
        ? `Sija ${rank}, seuraava top ${target}`
        : `Nouse top ${target}:een`,
    tiers: [
      {
        id: "seasonal-top-50",
        name: "Kauden top 50",
        description: "Nouse kuluvan kauden top 50 -sijoille.",
        target: 50,
      },
      {
        id: "seasonal-top-25",
        name: "Kauden top 25",
        description: "Nouse kuluvan kauden top 25 -sijoille.",
        target: 25,
      },
      {
        id: "seasonal-top-10",
        name: "Kauden top 10",
        description: "Nouse kuluvan kauden top 10 -sijoille.",
        target: 10,
      },
      {
        id: "seasonal-top-3",
        name: "Kauden top 3",
        description: "Nouse kuluvan kauden top 3 -sijoille.",
        target: 3,
      },
    ],
  },
  {
    id: "tournaments",
    name: "Vesiviikko",
    metric: "tournamentWins",
    describeNext: (value, next) =>
      next.manualOnly
        ? `Seuraava: ${next.name.replace("Vesiviikko ", "sija ")}`
        : remaining("voitto", "voittoa")(value, next),
    tiers: [
      {
        id: "vesiviikko-third",
        name: "Vesiviikko #3",
        description: "Sijoitu Vesiviikon bilisturnauksessa kolmanneksi.",
        target: 0,
        manualOnly: true,
      },
      {
        id: "vesiviikko-second",
        name: "Vesiviikko #2",
        description: "Sijoitu Vesiviikon bilisturnauksessa toiseksi.",
        target: 0,
        manualOnly: true,
      },
      {
        id: "vesiviikko-first",
        name: "Vesiviikko #1",
        description: "Voita Vesiviikon bilisturnaus.",
        target: 1,
      },
      {
        id: "two-tournament-wins",
        name: "Tuplamestari",
        description: "Voita kaksi Vesiviikon bilisturnausta.",
        target: 2,
      },
      {
        id: "three-tournament-wins",
        name: "Hattutemppu",
        description: "Voita kolme Vesiviikon bilisturnausta.",
        target: 3,
      },
      {
        id: "five-tournament-wins",
        name: "Dynastia",
        description: "Voita viisi Vesiviikon bilisturnausta.",
        target: 5,
      },
    ],
  },
];

export interface PlayerBadge extends BadgeDefinition {
  unlocked: boolean;
  // Mitä tähän tasoon vielä tarvitaan, esim. "Vielä 41 voittoa"
  remaining: string;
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

export interface XpBreakdown {
  games: number;
  wins: number;
  underTableWins: number;
  winStreaks: number;
  achievements: number;
}

export interface PlayerProgress {
  xp: number;
  xpBreakdown: XpBreakdown;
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
  stats: AchievementStats,
  options: { seasonRank: number | null; awardedBadgeIds: string[] },
): PlayerProgress => {
  const metrics: Record<BadgeMetric, number> = {
    games: stats.totalGames,
    wins: stats.wonGames,
    winStreak: stats.longestWinStreak,
    // Ilman kausipelejä ei ole sijaa, eikä mikään taso täyty
    seasonRank: options.seasonRank ?? Number.POSITIVE_INFINITY,
    uniqueOpponents: stats.uniqueOpponents,
    rivalryGames: stats.mostGamesAgainstOneOpponent,
    rivalryWins: stats.mostWinsAgainstOneOpponent,
    underTableWins: stats.underTableWins,
    giantWins: stats.giantWins,
    peakFargo: stats.peakFargo,
    nineBallWins: stats.nineBallWins,
    mostGamesInDay: stats.mostGamesInDay,
    longestWeekStreak: stats.longestWeekStreak,
    firstOfDay: stats.firstOfDay,
    firstOfWeek: stats.firstOfWeek,
    firstOfMonth: stats.firstOfMonth,
    firstOfYear: stats.firstOfYear,
    lastOfDay: stats.lastOfDay,
    lastOfWeek: stats.lastOfWeek,
    lastOfMonth: stats.lastOfMonth,
    lastOfYear: stats.lastOfYear,
    // Käsin myönnetty ykkössija voi olla sama turnaus, joten sitä ei lasketa päälle
    tournamentWins: Math.max(
      stats.tournamentWins,
      options.awardedBadgeIds.includes("vesiviikko-first") ? 1 : 0,
    ),
  };

  const badgeTracks = BADGE_TRACKS.map(
    ({
      id,
      name,
      metric,
      tiers,
      describeNext,
      startValue = 0,
      lowerIsBetter = false,
    }): PlayerBadgeTrack => {
      const value = metrics[metric];
      const isReached = (tier: BadgeDefinition) => {
        const tierValue = metrics[tier.metric ?? metric];
        return lowerIsBetter
          ? tierValue <= tier.target
          : tierValue >= tier.target;
      };
      const badges = tiers.map((tier) => ({
        ...tier,
        unlocked:
          options.awardedBadgeIds.includes(tier.id) ||
          (!tier.manualOnly && isReached(tier)),
        remaining:
          tier.manualOnly || tier.metric || metric === "seasonRank"
            ? tier.description
            : describeNext(value, tier),
      }));
      const level =
        badges.map(({ unlocked }) => unlocked).lastIndexOf(true) + 1;
      const current = badges[level - 1] ?? null;
      const next = badges[level] ?? null;
      const start = current?.target ?? startValue;
      return {
        id,
        name,
        tiers: badges,
        current,
        next,
        nextText: next && describeNext(value, next),
        progressToNext:
          next && next.target !== start && (current || !lowerIsBetter)
            ? Math.round(((value - start) / (next.target - start)) * 100)
            : 0,
        ball: getBallNumber(level, tiers.length),
      };
    },
  );

  const xpBreakdown: XpBreakdown = {
    games: stats.totalGames * XP_PER_GAME,
    wins: stats.wonGames * XP_PER_WIN,
    underTableWins: stats.underTableWins * XP_PER_UNDER_TABLE_WIN,
    winStreaks: stats.streakBonusWins * XP_PER_STREAK_WIN,
    achievements: badgeTracks
      .filter(({ id }) => !NO_XP_TRACK_IDS.includes(id))
      .flatMap(({ tiers }) =>
        tiers.map((tier, index) =>
          tier.unlocked
            ? XP_PER_BADGE_BALL * getBallNumber(index + 1, tiers.length)
            : 0,
        ),
      )
      .reduce((sum, xp) => sum + xp, 0),
  };
  const xp = Object.values(xpBreakdown).reduce((sum, part) => sum + part, 0);

  return {
    xp,
    xpBreakdown,
    ...getLevelProgress(xp),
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
  getBallNumber,
  getLevelProgress,
  getPlayerProgress,
  STREAK_BONUS_FROM,
  XP_PER_BADGE_BALL,
  XP_PER_GAME,
  XP_PER_STREAK_WIN,
  XP_PER_UNDER_TABLE_WIN,
  XP_PER_WIN,
  getBadgeDefinition,
  MANUAL_BADGE_IDS,
};
export type { ManualBadgeId };
