import { MANUAL_BADGE_IDS } from "@common/utils/achievements";
import { awardManualBadge } from "@server/db/players/badges";
import dbConf from "@server/utils/dbConf";

const main = async () => {
  const [playerIdArgument, badgeIdArgument] = process.argv.slice(2);
  const playerId = Number(playerIdArgument);

  if (!Number.isInteger(playerId) || playerId < 1) {
    throw new Error("Usage: yarn dev:badge:award <player-id> <badge-id>");
  }

  const badgeId = MANUAL_BADGE_IDS.find((id) => id === badgeIdArgument);
  if (!badgeId) {
    throw new Error(
      `Badge must be one of: ${MANUAL_BADGE_IDS.join(", ")}`,
    );
  }

  await awardManualBadge(playerId, badgeId);
  console.log(`Awarded ${badgeId} to player ${playerId}.`);
};

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await dbConf.sequelize.close();
  });
