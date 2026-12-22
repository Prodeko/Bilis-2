import type { ComponentProps } from "react";
import type { IconType } from "react-icons";
import {
  AiOutlineFire,
  AiOutlineHistory,
  AiOutlineLineChart,
  AiOutlinePercentage,
  AiOutlineSketch,
  AiOutlineTrophy,
} from "react-icons/ai";

import { HallOfFameStatRow } from "@/app/stats/localComponents/HallOfFame/HallOfFameStatRow";
import { type HofStat, getHallOfFame } from "@server/db/players/hofQueries";

type DivProps = ComponentProps<"div">;

type Props = DivProps;

const HOF_STATS: { key: HofStat; statName: string; Icon: IconType }[] = [
  { key: "peakElo", statName: "Highest Peak Fargo", Icon: AiOutlineTrophy },
  {
    key: "winStreak",
    statName: "Longest Win Streak",
    Icon: AiOutlineLineChart,
  },
  {
    key: "winPercentage",
    statName: "Current Highest Win Percentage",
    Icon: AiOutlinePercentage,
  },
  {
    key: "gamesPlayed",
    statName: "Most Games Played Alltime",
    Icon: AiOutlineSketch,
  },
  {
    key: "undertableWins",
    statName: "Most Opponents Put Undertable",
    Icon: AiOutlineFire,
  },
  {
    key: "gamesInOneDay",
    statName: "Most Games Played In A Single Day",
    Icon: AiOutlineHistory,
  },
];

export const HallOfFame = async ({ ...props }: Props) => {
  const hallOfFame = await getHallOfFame();

  return (
    <div {...props} className="flex h-full w-full flex-col gap-2 p-6">
      <h2 className="text-2xl font-bold text-neutral-100">Hall of Fame</h2>
      <div className="flex min-h-0 grow flex-col divide-y divide-neutral-600">
        {HOF_STATS.map(({ key, statName, Icon }) => {
          const holder = hallOfFame[key];
          return (
            holder && (
              <HallOfFameStatRow
                key={key}
                hofPlayer={holder}
                statName={statName}
                Icon={Icon}
              />
            )
          );
        })}
      </div>
    </div>
  );
};
