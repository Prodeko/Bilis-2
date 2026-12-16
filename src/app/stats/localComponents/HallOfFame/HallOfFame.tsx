import type { ComponentProps } from "react";
import {
  AiOutlineFire,
  AiOutlineHistory,
  AiOutlineLineChart,
  AiOutlinePercentage,
  AiOutlineSketch,
  AiOutlineTrophy,
} from "react-icons/ai";

import { HallOfFameStatRow } from "@/app/stats/localComponents/HallOfFame/HallOfFameStatRow";
// import { NEXT_PUBLIC_API_URL } from "@/config";
import {
  getHighestEloAllTimePlayer,
  getHighestStreak,
  getHighestWinPercentage,
  getMostGamesPlayed,
  getMostPlayedGamesInOneDay,
  getMostUndertableWins,
} from "@server/db/players/hofQueries";

type DivProps = ComponentProps<"div">;

type Props = DivProps;

export const HallOfFame = async ({ ...props }: Props) => {
  const hofIcons = [
    {
      statName: "Highest Peak Fargo",
      Icon: AiOutlineTrophy,
    },
    {
      statName: "Longest Win Streak",
      Icon: AiOutlineLineChart,
    },
    {
      statName: "Current Highest Win Percentage",
      Icon: AiOutlinePercentage,
    },
    {
      statName: "Most Games Played Alltime",
      Icon: AiOutlineSketch,
    },
    {
      statName: "Most Opponents Put Undertable",
      Icon: AiOutlineFire,
    },
    {
      statName: "Most Games Played In A Single Day",
      Icon: AiOutlineHistory,
    },
  ];

  // TODO: FIX THIS NEXT TIME
  // const req = await fetch(`${NEXT_PUBLIC_API_URL}/hof`, {
  //   // const req = await fetch("/api/hof", {
  //   method: "GET",
  //   headers: {
  //     "Content-Type": "application/json",
  //   },
  // });

  const hofPlayersStats = await Promise.all([
    getHighestEloAllTimePlayer(),
    getHighestStreak(),
    getHighestWinPercentage(),
    getMostGamesPlayed(),
    getMostUndertableWins(),
    getMostPlayedGamesInOneDay(),
  ]);

  // const hofPlayersStats = await req.json();
  const hofPlayers = hofIcons.map((icon, i) => {
    return {
      ...icon,
      hofPlayer: hofPlayersStats[i],
    };
  });

  return (
    <div {...props} className="flex h-full w-full flex-col gap-2 p-6">
      <h2 className="text-2xl font-bold text-neutral-100">Hall of Fame</h2>
      <div className="flex min-h-0 grow flex-col divide-y divide-neutral-600">
        {hofPlayers.map((player) => {
          return (
            <HallOfFameStatRow
              key={player.statName}
              hofPlayer={player.hofPlayer}
              statName={player.statName}
              Icon={player.Icon}
            />
          );
        })}
      </div>
    </div>
  );
};
