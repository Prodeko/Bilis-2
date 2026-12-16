import Image from "next/image";
import type { ComponentProps } from "react";
import { HiCog } from "react-icons/hi";

import { TextButton } from "@ui/Buttons/TextButton";
import { MottoCard } from "@ui/MottoCard";
import { PlayerEmoji } from "@ui/PlayerEmoji";
import { PlayerName } from "@ui/PlayerName";
import { PoolBall } from "@ui/PoolBall";

import type { Player } from "@common/types";
import { findTrackByBadge } from "@common/utils/achievements";
import { formatFullName } from "@common/utils/helperFunctions";
import { getReward } from "@common/utils/rewards";
import billiardPic from "@public/images/billiard–closeup.jpg";
import { getPlayerById } from "@server/db/players";
import { getPlayerProgressForId } from "@server/db/players/badges";

type HeaderProps = ComponentProps<"header">;

interface Props extends HeaderProps {
  playerId: number;
}

export const ProfileHeader = async ({ playerId, ...props }: Props) => {
  const player = (await getPlayerById(playerId).then((player) =>
    player?.toJSON(),
  )) as Player;
  const { id, motto } = player;
  const background = getReward("backgroundId", player.backgroundId);
  const name = formatFullName(player, false, !!player.nickname);
  // Näytetään aina sarjan nykyinen taso, vaikka valinta olisi tehty aiemmin
  const featuredTrack = player.featuredBadgeId
    ? findTrackByBadge(
        (await getPlayerProgressForId(playerId)).badgeTracks,
        player.featuredBadgeId,
      )
    : undefined;
  const featuredBadge = featuredTrack?.current;

  return (
    <header {...props} className="relative h-72">
      {background ? (
        <div
          aria-hidden="true"
          className={`absolute inset-0 ${background.className}`}
        />
      ) : (
        <Image
          src={billiardPic}
          alt="Billiard Player"
          style={{ objectFit: "cover" }}
          fill
          priority
        />
      )}
      <div
        className={`relative col-span-full grid h-72 w-full grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-12 p-12 ${
          background
            ? ""
            : "bg-gradient-to-tr from-neutral-900 to-neutral-800 opacity-80"
        }`}
      >
        <div className="flex aspect-square h-full items-center justify-center rounded-[50%] bg-white text-7xl font-bold shadow-lg">
          <span className="flex h-full w-full items-center justify-center">
            <PlayerEmoji player={player} />
          </span>
        </div>
        <div className="flex flex-col items-center justify-center gap-4 text-neutral-100">
          <span className="max-w-full truncate text-center text-4xl font-semibold text-white">
            <PlayerName animate="always" player={player} showEmoji={false} />
          </span>
          {featuredTrack && featuredBadge && (
            <span
              aria-label={`Featured badge: ${featuredBadge.name}`}
              className="inline-flex items-center gap-3 rounded-full bg-neutral-950 py-1 pl-1 pr-5 font-bold text-white"
              title={featuredBadge.description}
            >
              <PoolBall number={featuredTrack.ball} size="sm" />
              {featuredBadge.name}
            </span>
          )}
          <TextButton
            intent={"primary"}
            buttonType="a"
            href={`/player/${id}/edit`}
            text="Edit player"
            RightIcon={HiCog}
          />
        </div>
        <MottoCard text={motto} author={name} switching={false} />
      </div>
    </header>
  );
};
