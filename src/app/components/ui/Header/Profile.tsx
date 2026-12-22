import Link from "next/link";
import type { ComponentProps } from "react";
import { HiPencil, HiPhotograph } from "react-icons/hi";

import { TextButton } from "@ui/Buttons/TextButton";
import { MottoCard } from "@ui/MottoCard";
import { PlayerEmoji } from "@ui/PlayerEmoji";
import { PlayerName } from "@ui/PlayerName";
import { PoolBall } from "@ui/PoolBall";

import {
  findTrackByBadge,
  getPlayerProgress,
} from "@common/utils/achievements";
import { formatFullName } from "@common/utils/helperFunctions";
import { getReward } from "@common/utils/rewards";
import { ProfileBackground } from "@components/Profile/ProfileBackground";
import { getProfile } from "@server/db/players/profile";

type HeaderProps = ComponentProps<"header">;

interface Props extends HeaderProps {
  playerId: number;
}

// Kynä, joka tulee esiin, kun muokattavaa kohtaa osoittaa
const EditHint = ({ className }: { className: string }) => (
  <span
    aria-hidden="true"
    className={`absolute rounded-full bg-neutral-950 p-2 text-white opacity-0 transition-opacity duration-150 group-hover/edit:opacity-100 group-focus-visible/edit:opacity-100 motion-reduce:transition-none ${className}`}
  >
    <HiPencil className="h-5 w-5" />
  </span>
);

export const ProfileHeader = async ({ playerId, ...props }: Props) => {
  const { player, stats, seasonRank, awardedBadgeIds } =
    await getProfile(playerId);
  const { id, motto } = player;
  const editUrl = `/player/${id}/edit`;
  const name = formatFullName(player, false, !!player.nickname);
  // Näytetään aina sarjan nykyinen taso, vaikka valinta olisi tehty aiemmin
  const featuredTrack = player.featuredBadgeId
    ? findTrackByBadge(
        getPlayerProgress(stats, { seasonRank, awardedBadgeIds }).badgeTracks,
        player.featuredBadgeId,
      )
    : undefined;
  const featuredBadge = featuredTrack?.current;

  return (
    <header {...props} className="relative h-72">
      <ProfileBackground backgroundId={player.backgroundId} priority />
      <div className="relative col-span-full grid h-72 w-full grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-12 p-12">
        <Link
          aria-label="Change emoji"
          className={`group/edit relative flex aspect-square h-full items-center justify-center rounded-[50%] bg-white text-7xl font-bold shadow-lg ${
            getReward("emojiFrameId", player.emojiFrameId)?.className ?? ""
          }`}
          data-animate="always"
          href={`${editUrl}#emoji`}
        >
          <PlayerEmoji player={player} />
          <EditHint className="bottom-1 right-1" />
        </Link>
        <div className="flex flex-col items-center justify-center gap-4 text-neutral-100">
          <Link
            className="group/edit relative max-w-full text-center text-4xl font-semibold text-white"
            href={`${editUrl}#name`}
          >
            <span className="block truncate py-1 drop-shadow-[0_1px_3px_rgb(0_0_0/0.9)]">
              <PlayerName animate="always" player={player} showEmoji={false} />
            </span>
            <EditHint className="left-full top-1/2 ml-1 -translate-y-1/2" />
          </Link>
          {featuredTrack && featuredBadge && (
            <Link
              aria-label={`Featured badge: ${featuredBadge.name}`}
              className="inline-flex items-center gap-3 rounded-full bg-neutral-950 py-1 pl-1 pr-5 font-bold text-white"
              href={`${editUrl}#badge`}
              title={featuredBadge.description}
            >
              <PoolBall number={featuredTrack.ball} size="sm" />
              {featuredBadge.name}
            </Link>
          )}
          <TextButton
            intent={"primary"}
            buttonType="a"
            href={editUrl}
            text="Customize profile"
            RightIcon={HiPencil}
          />
        </div>
        <MottoCard text={motto} author={name} switching={false} />
      </div>
      <Link
        aria-label="Change background"
        className="absolute right-4 top-4 rounded-full bg-neutral-950 p-2 text-white hover:bg-neutral-700"
        href={`${editUrl}#background`}
        title="Change background"
      >
        <HiPhotograph aria-hidden="true" className="h-5 w-5" />
      </Link>
    </header>
  );
};
