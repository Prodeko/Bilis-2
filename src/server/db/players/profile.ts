import { cache } from "react";

import type { Player } from "@common/types";
import { getPlayerGameData } from "@server/db/games/derivatives";

import { getPlayerById, isPlayerInSeasonTopTen } from ".";
import { getExtraAchievementStats } from "./achievementStats";
import { getAwardedBadgeIds } from "./badges";

/**
 * Everything the profile page shows. The header, stats and charts all call
 * this, and cache() makes them share one set of queries per page load.
 * Nothing is kept between page loads, so the data is always fresh.
 */
export const getProfile = cache(async (playerId: number) => {
  const [
    player,
    { stats, timeSeries },
    extraStats,
    seasonTopTen,
    awardedBadgeIds,
  ] = await Promise.all([
    getPlayerById(playerId),
    getPlayerGameData(playerId),
    getExtraAchievementStats(playerId),
    isPlayerInSeasonTopTen(playerId),
    getAwardedBadgeIds(playerId),
  ]);
  if (!player) throw new Error(`Player with id ${playerId} not found`);

  return {
    player: player.toJSON() as Player & {
      createdAt: string;
      updatedAt: string;
    },
    stats: { ...stats, ...extraStats },
    timeSeries,
    seasonTopTen,
    awardedBadgeIds,
  };
});
