import { max, round } from "lodash";
import type { ComponentProps } from "react";
import { FiCalendar, FiFolder, FiPlay, FiTarget, FiTrendingUp } from "react-icons/fi";

import { DEFAULT_ELO } from "@common/utils/constants";
import { formatIsoStringToDate } from "@common/utils/helperFunctions";
import {
  getPlayerDetailedGames,
  getPlayerStats,
} from "@server/db/games/derivatives";
import { getPlayerById, isPlayerInSeasonTopTen } from "@server/db/players";
import { getExtraAchievementStats } from "@server/db/players/achievementStats";
import { getAwardedBadgeIds } from "@server/db/players/badges";
import type { PlayerModel } from "@server/models";

import Achievements from "../Achievements";
import ProfileStat from "./ProfileStat";

type DivProps = ComponentProps<"div">;

interface Props extends DivProps {
  playerId: number;
}

const ProfileStats = async ({ playerId, ...props }: Props) => {
  const [player, playerStats, extraStats, gameData, seasonTopTen, awardedBadgeIds] =
    await Promise.all([
      getPlayerById(playerId).then((player) =>
        player?.toJSON(),
      ) as Promise<PlayerModel>,
      getPlayerStats(playerId),
      getExtraAchievementStats(playerId),
      getPlayerDetailedGames(playerId),
      isPlayerInSeasonTopTen(playerId),
      getAwardedBadgeIds(playerId),
    ]);
  const { elo } = player;
  const maxElo = max(gameData.map((g) => g.currentElo)) ?? elo;
  const winsValue = `${playerStats.wonGames.toString()} (${round(
    playerStats.winPercentage,
    2,
  ).toFixed(2)}%)`;

  return (
    <div {...props} className="p-12">
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 2xl:grid-cols-5">
        <ProfileStat
          label="Fargo"
          Icon={FiTrendingUp}
          subStatistics={[
            { label: "Current", value: round(elo, 2).toFixed(2) },
            { label: "All-time best", value: round(maxElo, 2).toFixed(2) },
            { label: "Seasonal best", value: "TBD" },
          ]}
        />
        <ProfileStat
          label="Games"
          Icon={FiPlay}
          subStatistics={[
            { label: "Total", value: playerStats.totalGames.toString() },
            { label: "Wins", value: winsValue },
            {
              label: "Longest win streak",
              value: playerStats.longestWinStreak.toString(),
            },
          ]}
        />
        <ProfileStat
          Icon={FiFolder}
          label="History"
          subStatistics={[
            { label: "ID", value: playerId.toString() },
            { label: "Created", value: formatIsoStringToDate(player.createdAt) },
            { label: "Updated", value: formatIsoStringToDate(player.updatedAt) },
          ]}
        />
        <ProfileStat
          Icon={FiTarget}
          label="Rivaliteetit"
          subStatistics={[
            { label: "Eri vastustajia", value: playerStats.uniqueOpponents.toString() },
            { label: "Eniten pelejä yhtä vastaan", value: playerStats.mostGamesAgainstOneOpponent.toString() },
            { label: "Eniten voittoja yhtä vastaan", value: playerStats.mostWinsAgainstOneOpponent.toString() },
          ]}
        />
        <ProfileStat
          Icon={FiCalendar}
          label="Seasonal"
          subStatistics={[
            {
              label: "Fargo",
              value: round(player.seasonElo, 2).toFixed(2) ?? DEFAULT_ELO,
            },
            {
              label: "Games",
              value: playerStats.seasonal.totalGames?.toString() ?? 0,
            },
            {
              label: "Win %",
              value: playerStats.seasonal.winPercentage?.toString() ?? "NaN",
            },
          ]}
        />
      </div>
      <Achievements
        stats={{ ...playerStats, ...extraStats }}
        seasonTopTen={seasonTopTen}
        awardedBadgeIds={awardedBadgeIds}
      />
    </div>
  );
};

export default ProfileStats;
