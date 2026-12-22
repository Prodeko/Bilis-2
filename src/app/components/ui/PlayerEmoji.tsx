import type { Player } from "@common/types";
import { getReward } from "@common/utils/rewards";

interface Props {
  player: Pick<Player, "emoji" | "animatedEmojiId">;
  // "hover" pitää listat rauhallisina: animaatio pyörii vain osoittaessa
  animate?: "always" | "hover";
}

export const PlayerEmoji = ({ player, animate = "always" }: Props) => {
  const reward = getReward("animatedEmojiId", player.animatedEmojiId);
  if (!reward) return <span>{player.emoji}</span>;

  const always = animate === "always";
  return (
    <span className="inline-block">
      <span
        className={
          always
            ? "hidden motion-reduce:inline"
            : "motion-safe:group-hover/name:hidden"
        }
      >
        {reward.glyph}
      </span>
      <img
        alt=""
        className={`h-[1.2em] w-[1.2em] align-[-0.2em] ${
          always
            ? "inline-block motion-reduce:hidden"
            : "hidden motion-safe:group-hover/name:inline-block"
        }`}
        loading={always ? "eager" : "lazy"}
        src={reward.src}
      />
    </span>
  );
};
