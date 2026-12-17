import type { Player } from "@common/types";

// Palkinnot avautuvat bädgeistä. Uuden voi lisätä tähän listaan ilman
// tietokantamuutoksia.
interface BaseReward {
  id: string;
  name: string;
  // Mikä tahansa näistä bädgeistä avaa palkinnon. Tyhjä lista: kaikille auki
  badgeIds: string[];
}

export interface NicknameReward extends BaseReward {
  kind: "nicknameStyleId";
  className: string;
}

export interface EmojiReward extends BaseReward {
  kind: "animatedEmojiId";
  // Näytetään, kun animaatio ei pyöri
  glyph: string;
  src: string;
  // Poistetaan pelaajalta, kun hän menettää bädgin
  onlyWhileUnlocked?: boolean;
}

export interface BackgroundReward extends BaseReward {
  kind: "backgroundId";
  className: string;
}

export interface FrameReward extends BaseReward {
  kind: "emojiFrameId";
  className: string;
}

export type Reward =
  | NicknameReward
  | EmojiReward
  | BackgroundReward
  | FrameReward;
export type RewardKind = Reward["kind"];
export type RewardChoices = Record<RewardKind, string | null>;

export const REWARDS: Reward[] = [
  {
    kind: "nicknameStyleId",
    id: "rainbow",
    name: "Rainbow",
    badgeIds: [],
    className: "nick-rainbow",
  },
  {
    kind: "nicknameStyleId",
    id: "prodeko",
    name: "Prodeko blue",
    badgeIds: [],
    className: "nick-prodeko",
  },
  {
    kind: "nicknameStyleId",
    id: "mint",
    name: "Mint",
    badgeIds: [],
    className: "nick-mint",
  },
  {
    kind: "nicknameStyleId",
    id: "sunset",
    name: "Sunset",
    badgeIds: ["ten-wins"],
    className: "nick-sunset",
  },
  {
    kind: "nicknameStyleId",
    id: "neon-pink",
    name: "Neon pink",
    badgeIds: ["fifty-wins"],
    className: "nick-neon-pink",
  },
  {
    kind: "nicknameStyleId",
    id: "flame",
    name: "Fire",
    badgeIds: ["ten-win-streak"],
    className: "nick-flame",
  },
  {
    kind: "nicknameStyleId",
    id: "eight-ball",
    name: "Eight-ball",
    badgeIds: ["hundred-opponents"],
    className: "nick-eight-ball",
  },
  {
    kind: "nicknameStyleId",
    id: "holographic",
    name: "Hologram",
    badgeIds: ["two-fifty-wins"],
    className: "nick-holographic",
  },
  {
    kind: "nicknameStyleId",
    id: "bronze",
    name: "Bronze",
    badgeIds: ["first-win", "vesiviikko-third"],
    className: "text-[#e8a66f]",
  },
  {
    kind: "nicknameStyleId",
    id: "ice",
    name: "Ice blue",
    badgeIds: ["ten-opponents"],
    className: "text-[#8fdcff]",
  },
  {
    kind: "nicknameStyleId",
    id: "violet",
    name: "Violet",
    badgeIds: ["hundred-games"],
    className: "nick-violet",
  },
  {
    kind: "nicknameStyleId",
    id: "silver",
    name: "Silver",
    badgeIds: ["vesiviikko-second"],
    className: "nick-silver",
  },
  {
    kind: "nicknameStyleId",
    id: "gold",
    name: "Gold",
    badgeIds: ["thousand-games", "vesiviikko-first"],
    className: "nick-gold",
  },
  {
    kind: "animatedEmojiId",
    id: "rainbow",
    name: "Rainbow",
    badgeIds: [],
    glyph: "🌈",
    src: "/emojis/rainbow.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "party",
    name: "Party",
    badgeIds: ["ten-games"],
    glyph: "🎉",
    src: "/emojis/party.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "rocket",
    name: "Rocket",
    badgeIds: ["three-win-streak"],
    glyph: "🚀",
    src: "/emojis/rocket.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "cheers",
    name: "Cheers",
    badgeIds: ["ten-opponents"],
    glyph: "🥂",
    src: "/emojis/cheers.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "unicorn",
    name: "Unicorn",
    badgeIds: ["fifty-opponents"],
    glyph: "🦄",
    src: "/emojis/unicorn.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "hundred",
    name: "Hundred",
    badgeIds: ["hundred-games"],
    glyph: "💯",
    src: "/emojis/hundred.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "skull",
    name: "Skull",
    badgeIds: ["rival-tamer-ten"],
    glyph: "💀",
    src: "/emojis/skull.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "crown",
    name: "Crown",
    badgeIds: ["two-fifty-wins"],
    glyph: "👑",
    src: "/emojis/crown.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "fire",
    name: "Flame",
    badgeIds: ["five-win-streak"],
    glyph: "🔥",
    src: "/emojis/fire.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "dragon",
    name: "Dragon",
    badgeIds: ["rival-tamer-five"],
    glyph: "🐉",
    src: "/emojis/dragon.webp",
  },
  {
    kind: "animatedEmojiId",
    id: "star",
    name: "Star",
    badgeIds: ["seasonal-top-10"],
    glyph: "🌟",
    src: "/emojis/star.webp",
    onlyWhileUnlocked: true,
  },
  {
    kind: "animatedEmojiId",
    id: "trophy",
    name: "Trophy",
    badgeIds: ["vesiviikko-first", "vesiviikko-second", "vesiviikko-third"],
    glyph: "🏆",
    src: "/emojis/trophy.webp",
  },
  {
    kind: "backgroundId",
    id: "rainbow",
    name: "Rainbow",
    badgeIds: [],
    className: "bg-rainbow",
  },
  {
    kind: "backgroundId",
    id: "prodeko",
    name: "Overalls",
    badgeIds: [],
    className: "bg-prodeko",
  },
  {
    kind: "backgroundId",
    id: "wappu",
    name: "Wappu",
    badgeIds: ["ten-wins"],
    className: "bg-wappu",
  },
  {
    kind: "backgroundId",
    id: "sauna",
    name: "Sauna",
    badgeIds: ["three-win-streak"],
    className: "bg-sauna",
  },
  {
    kind: "backgroundId",
    id: "sitsit",
    name: "Sitsit",
    badgeIds: ["rivalry-ten"],
    className: "bg-sitsit",
  },
  {
    kind: "backgroundId",
    id: "aurora",
    name: "Northern lights",
    badgeIds: ["fifty-opponents"],
    className: "bg-aurora",
  },
  {
    kind: "backgroundId",
    id: "rack",
    name: "Guild room",
    badgeIds: ["hundred-wins"],
    className: "bg-rack",
  },
  {
    kind: "backgroundId",
    id: "green-felt",
    name: "Green felt",
    badgeIds: ["ten-games"],
    className: "bg-felt",
  },
  {
    kind: "backgroundId",
    id: "neon",
    name: "Neon",
    badgeIds: ["fifty-games"],
    className: "bg-neon",
  },
  {
    kind: "backgroundId",
    id: "space",
    name: "Space",
    badgeIds: ["five-hundred-games"],
    className: "bg-space",
  },
  // Kehys profiilin emojin ympärillä
  {
    kind: "emojiFrameId",
    id: "prodeko",
    name: "Prodeko",
    badgeIds: [],
    className: "frame frame-prodeko",
  },
  {
    kind: "emojiFrameId",
    id: "rainbow",
    name: "Rainbow",
    badgeIds: [],
    className: "frame frame-rainbow",
  },
  {
    kind: "emojiFrameId",
    id: "bronze",
    name: "Bronze",
    badgeIds: ["five-games-in-day"],
    className: "frame frame-bronze",
  },
  {
    kind: "emojiFrameId",
    id: "felt",
    name: "Green felt",
    badgeIds: ["four-week-streak"],
    className: "frame frame-felt",
  },
  {
    kind: "emojiFrameId",
    id: "eight-ball",
    name: "Eight ball",
    badgeIds: ["fargo-500"],
    className: "frame frame-eight-ball",
  },
  {
    kind: "emojiFrameId",
    id: "nine-ball",
    name: "Nine ball",
    badgeIds: ["first-nine-ball-win"],
    className: "frame frame-nine-ball",
  },
  {
    kind: "emojiFrameId",
    id: "silver",
    name: "Silver",
    badgeIds: ["five-giants"],
    className: "frame frame-silver",
  },
  {
    kind: "emojiFrameId",
    id: "sunrise",
    name: "Sunrise",
    badgeIds: ["first-game-of-week"],
    className: "frame frame-sunrise",
  },
  {
    kind: "emojiFrameId",
    id: "night",
    name: "Night shift",
    badgeIds: ["last-game-of-week"],
    className: "frame frame-night",
  },
  {
    kind: "emojiFrameId",
    id: "flame",
    name: "Flame",
    badgeIds: ["twenty-games-in-day"],
    className: "frame frame-flame",
  },
  {
    kind: "emojiFrameId",
    id: "gold",
    name: "Gold",
    badgeIds: ["vesiviikko-first", "fargo-600"],
    className: "frame frame-gold",
  },
  {
    kind: "emojiFrameId",
    id: "holographic",
    name: "Holographic",
    badgeIds: ["twenty-five-giants"],
    className: "frame frame-holographic",
  },
];

export const REWARD_KINDS: RewardKind[] = [
  "nicknameStyleId",
  "animatedEmojiId",
  "backgroundId",
  "emojiFrameId",
];

export const getReward = <K extends RewardKind>(
  kind: K,
  id: string | null | undefined,
): Extract<Reward, { kind: K }> | undefined =>
  REWARDS.find(
    (reward): reward is Extract<Reward, { kind: K }> =>
      reward.kind === kind && reward.id === id,
  );

export const isRewardUnlocked = (reward: Reward, unlockedBadgeIds: string[]) =>
  reward.badgeIds.length === 0 ||
  reward.badgeIds.some((id) => unlockedBadgeIds.includes(id));

/**
 * Returns an error if the update picks a reward the player may not use.
 * Keeping the current choice is always allowed.
 */
export const findRewardError = (
  update: Partial<RewardChoices>,
  current: Partial<Pick<Player, RewardKind>>,
  unlockedBadgeIds: string[],
): string | null => {
  for (const kind of REWARD_KINDS) {
    const id = update[kind];
    if (id === undefined || id === null || id === current[kind]) continue;
    const reward = getReward(kind, id);
    if (!reward) return `Unknown reward: ${id}`;
    if (!isRewardUnlocked(reward, unlockedBadgeIds))
      return "Players can only use rewards they have unlocked.";
  }
  return null;
};
