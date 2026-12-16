import type { Player } from "@common/types";

// Palkinnot avautuvat bädgeistä. Uuden voi lisätä tähän listaan ilman
// tietokantamuutoksia.
interface BaseReward {
  id: string;
  name: string;
  // Mikä tahansa näistä bädgeistä avaa palkinnon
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

export type Reward = NicknameReward | EmojiReward | BackgroundReward;
export type RewardKind = Reward["kind"];
export type RewardChoices = Record<RewardKind, string | null>;

export const REWARDS: Reward[] = [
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
];

export const REWARD_KINDS: RewardKind[] = [
  "nicknameStyleId",
  "animatedEmojiId",
  "backgroundId",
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
