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
  // Kapeisiin listoihin: vain lempinimi, koko nimi osoittaessa
  short?: boolean;
}

export const PlayerName = ({
  player,
  showEmoji = true,
  animate = "hover",
  short = false,
}: Props) => {
  const { firstName, lastName, nickname, nicknameStyleId } = player;
  const fullName = `${firstName} ${nickname ? `"${nickname}" ` : ""}${lastName}`;
  const nicknameClass = getReward(
    "nicknameStyleId",
    nicknameStyleId,
  )?.className;

  if (short)
    return (
      <span className="group/name" data-animate={animate} title={fullName}>
        {showEmoji && (
          <>
            <PlayerEmoji animate={animate} player={player} />{" "}
          </>
        )}
        {nickname ? (
          <span className={nicknameClass}>{nickname}</span>
        ) : (
          `${firstName} ${lastName}`
        )}
        <span className="sr-only">, {fullName}</span>
      </span>
    );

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
          <span className={nicknameClass}>&quot;{nickname}&quot;</span>{" "}
        </>
      )}
      {lastName}
    </span>
  );
};
