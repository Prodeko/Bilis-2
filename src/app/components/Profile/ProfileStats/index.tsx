import { max, round } from "lodash";
import type { ComponentProps } from "react";
import { FiCalendar, FiPlay, FiTarget, FiTrendingUp } from "react-icons/fi";

import { DEFAULT_ELO } from "@common/utils/constants";
import { getProfile } from "@server/db/players/profile";

import Achievements from "../Achievements";
import ProfileStat from "./ProfileStat";

type DivProps = ComponentProps<"div">;

interface Props extends DivProps {
  playerId: number;
}

const ProfileStats = async ({ playerId, ...props }: Props) => {
  const {
    player,
    stats: playerStats,
    timeSeries,
    seasonRank,
    awardedBadgeIds,
  } = await getProfile(playerId);
  const { elo } = player;
  const maxElo = max(timeSeries.map((g) => g.currentElo)) ?? elo;
  const formatPercentage = (value: number) => `${round(value, 1)}%`;
  const season = playerStats.seasonal;
  // Kauden Fargo jää talteen edelliseltä kaudelta, joten näytetään se vain,
  // kun pelaaja on pelannut tällä kaudella
  const playedThisSeason = season.totalGames > 0;

  return (
    <div {...props} className="p-12">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 2xl:grid-cols-4">
        <ProfileStat
          label="Fargo"
          Icon={FiTrendingUp}
          subStatistics={[
            { label: "Current", value: Math.round(elo).toString() },
            { label: "All-time best", value: Math.round(maxElo).toString() },
          ]}
        />
        <ProfileStat
          label="Games"
          Icon={FiPlay}
          subStatistics={[
            { label: "Total", value: playerStats.totalGames.toString() },
            {
              label: "Wins",
              value: `${playerStats.wonGames} (${formatPercentage(
                playerStats.winPercentage,
              )})`,
            },
            {
              label: "Longest win streak",
              value: playerStats.longestWinStreak.toString(),
            },
          ]}
        />
        <ProfileStat
          Icon={FiTarget}
          label="Rivaliteetit"
          subStatistics={[
            {
              label: "Eri vastustajia",
              value: playerStats.uniqueOpponents.toString(),
            },
            {
              label: "Eniten pelejä yhtä vastaan",
              value: playerStats.mostGamesAgainstOneOpponent.toString(),
            },
            {
              label: "Eniten voittoja yhtä vastaan",
              value: playerStats.mostWinsAgainstOneOpponent.toString(),
            },
          ]}
        />
        <ProfileStat
          Icon={FiCalendar}
          label="Seasonal"
          subStatistics={
            playedThisSeason
              ? [
                  {
                    label: "Fargo",
                    value: Math.round(
                      player.seasonElo ?? DEFAULT_ELO,
                    ).toString(),
                  },
                  { label: "Games", value: season.totalGames.toString() },
                  {
                    label: "Wins",
                    value: `${season.wonGames} (${formatPercentage(
                      season.winPercentage,
                    )})`,
                  },
                ]
              : [{ label: "No games this season", value: "" }]
          }
        />
      </div>
      <Achievements
        stats={playerStats}
        seasonRank={seasonRank}
        awardedBadgeIds={awardedBadgeIds}
      />
    </div>
  );
};

export default ProfileStats;
