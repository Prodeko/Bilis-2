import { getPlayerProgress } from "@common/utils/achievements";
import type { ManualBadgeId } from "@common/utils/achievements";
import { getPlayerStats } from "@server/db/games/derivatives";
import { PlayerBadgeModel, PlayerModel } from "@server/models";

import { isPlayerInSeasonTopTen } from ".";
import { getExtraAchievementStats } from "./achievementStats";

const getAwardedBadgeIds = async (playerId: number): Promise<string[]> => {
  const awardedBadges = await PlayerBadgeModel.findAll({
    attributes: ["badgeId"],
    where: { playerId },
  });

  return awardedBadges.map((badge) => badge.badgeId);
};

const awardManualBadge = async (
  playerId: number,
  badgeId: ManualBadgeId,
): Promise<void> => {
  const player = await PlayerModel.findByPk(playerId);
  if (!player) throw new Error(`Player with id ${playerId} not found`);

  await PlayerBadgeModel.findOrCreate({
    where: { playerId, badgeId },
    defaults: { playerId, badgeId },
  });
};

const getPlayerProgressForId = async (playerId: number) => {
  const [stats, extraStats, seasonTopTen, awardedBadgeIds] = await Promise.all([
    getPlayerStats(playerId),
    getExtraAchievementStats(playerId),
    isPlayerInSeasonTopTen(playerId),
    getAwardedBadgeIds(playerId),
  ]);

  return getPlayerProgress(
    { ...stats, ...extraStats },
    { seasonTopTen, awardedBadgeIds },
  );
};

export { getAwardedBadgeIds, awardManualBadge, getPlayerProgressForId };
