import { PlayerEmoji } from "@ui/PlayerEmoji";

import type { Player } from "@common/types";
import { getReward } from "@common/utils/rewards";

interface Props {
  player: Pick<
    Player,
    | "firstName"
    | "lastName"
    | "nickname"
    | "emoji"
    | "animatedEmojiId"
    | "nicknameStyleId"
  >;
  showEmoji?: boolean;
  animate?: "always" | "hover";
}

export const PlayerName = ({
  player,
  showEmoji = true,
  animate = "hover",
}: Props) => {
  const { firstName, lastName, nickname, nicknameStyleId } = player;
  return (
    <span className="group/name" data-animate={animate}>
      {showEmoji && (
        <>
          <PlayerEmoji animate={animate} player={player} />{" "}
        </>
      )}
      {firstName}{" "}
      {nickname && (
        <>
          <span
            className={getReward("nicknameStyleId", nicknameStyleId)?.className}
          >
            &quot;{nickname}&quot;
          </span>{" "}
        </>
      )}
      {lastName}
    </span>
  );
};
