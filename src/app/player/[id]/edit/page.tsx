import type { Player } from "@common/types";
import { BackButton } from "@components/Player/BackButton";
import { PlayerForm } from "@components/Player/PlayerForm";
import { PlayerLayoutInner } from "@components/Player/PlayerLayout/Inner";
import { getPlayerById } from "@server/db/players";
import { getPlayerProgressForId } from "@server/db/players/badges";

const editPlayer = async ({ params }: { params: { id: number } }) => {
  const id = Number(params.id);
  const [playerData, playerProgress] = await Promise.all([
    getPlayerById(id),
    getPlayerProgressForId(id),
  ]);
  const player = playerData?.toJSON() as Player;
  const availableBadges = playerProgress.badges.filter(
    (badge) => badge.unlocked || badge.id === player?.featuredBadgeId,
  );

  return (
    <PlayerLayoutInner>
      <BackButton route={`/player/${player.id}`} />
      <PlayerForm player={player} availableBadges={availableBadges} />
    </PlayerLayoutInner>
  );
};

export default editPlayer;

export const dynamic = "force-dynamic";
