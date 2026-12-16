import type { Player } from "@common/types";
import { ProfileEditor } from "@components/Player/ProfileEditor";
import { getPlayerById } from "@server/db/players";
import { getPlayerProgressForId } from "@server/db/players/badges";

import { parsePlayerId } from "../parsePlayerId";

const editPlayer = async ({ params }: { params: { id: string } }) => {
  const id = await parsePlayerId(params.id);
  const [playerData, playerProgress] = await Promise.all([
    getPlayerById(id),
    getPlayerProgressForId(id),
  ]);
  const player = playerData?.toJSON() as Player;

  return (
    <ProfileEditor badgeTracks={playerProgress.badgeTracks} player={player} />
  );
};

export default editPlayer;

export const dynamic = "force-dynamic";
