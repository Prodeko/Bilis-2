import { ChoiceChip, EmptyPreview } from "@ui/ChoiceChip";

import { getBadgeDefinition } from "@common/utils/achievements";
import {
  REWARDS,
  REWARD_KINDS,
  type Reward,
  type RewardChoices,
  type RewardKind,
  isRewardUnlocked,
} from "@common/utils/rewards";

const TITLES: Record<RewardKind, string> = {
  nicknameStyleId: "Nickname color",
  animatedEmojiId: "Animated emoji",
  backgroundId: "Profile background",
};

const RewardPreview = ({ reward }: { reward: Reward }) => {
  const circle =
    "flex h-9 w-9 items-center justify-center rounded-full bg-neutral-950 text-xl font-bold";
  switch (reward.kind) {
    case "nicknameStyleId":
      return (
        <span aria-hidden="true" className={`${circle} ${reward.className}`}>
          A
        </span>
      );
    case "animatedEmojiId":
      return (
        <span aria-hidden="true" className={circle}>
          {reward.glyph}
        </span>
      );
    case "backgroundId":
      return (
        <span
          aria-hidden="true"
          className={`h-9 w-9 rounded-full ${reward.className}`}
        />
      );
  }
};

interface Props {
  choices: RewardChoices;
  saved: RewardChoices;
  unlockedBadgeIds: string[];
  onChange: (kind: RewardKind, id: string | null) => void;
}

export const RewardPicker = ({
  choices,
  saved,
  unlockedBadgeIds,
  onChange,
}: Props) => (
  <div className="grid w-full gap-8 lg:grid-cols-3">
    {REWARD_KINDS.map((kind) => (
      <fieldset key={kind}>
        <legend className="text-lg font-medium">{TITLES[kind]}</legend>
        <div className="mt-3 flex flex-wrap gap-3">
          <ChoiceChip
            checked={choices[kind] === null}
            group={kind}
            id="default"
            label="Default"
            onSelect={() => onChange(kind, null)}
            preview={<EmptyPreview />}
          />
          {REWARDS.filter((reward) => reward.kind === kind).map((reward) => {
            const usable =
              isRewardUnlocked(reward, unlockedBadgeIds) ||
              saved[kind] === reward.id;
            const badges = reward.badgeIds.map(getBadgeDefinition);
            const hint =
              badges.length === 1
                ? `${badges[0]?.name}: ${badges[0]?.description}`
                : badges.map((badge) => badge?.name).join(" tai ");
            return (
              <ChoiceChip
                checked={choices[kind] === reward.id}
                group={kind}
                id={reward.id}
                key={reward.id}
                label={reward.name}
                lockedHint={usable ? undefined : hint}
                onSelect={() => onChange(kind, reward.id)}
                preview={<RewardPreview reward={reward} />}
              />
            );
          })}
        </div>
      </fieldset>
    ))}
  </div>
);
