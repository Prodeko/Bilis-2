import type { ComponentProps } from "react";

import TimeSeriesChart from "@ui/TimeSeriesChart/TimeSeriesChart";

import { PlayerComparison } from "@components/Profile/ProfileCharts/PlayerComparison";
import { getPlayerDetailedGames } from "@server/db/games/derivatives";

type DivProps = ComponentProps<"div">;

interface Props extends DivProps {
  playerId: number;
}

const ProfileCharts = async ({ playerId, ...props }: Props) => {
  const gameData = await getPlayerDetailedGames(playerId);
  return (
    <div
      {...props}
      className="grid grid-cols-1 gap-x-12 gap-y-12 p-6 lg:max-h-full lg:grid-cols-2 lg:p-16"
    >
      <div className="grid h-[28rem] min-w-0 grid-rows-[auto_minmax(0_,1fr)] gap-y-4 text-neutral-50 lg:h-auto lg:max-h-full">
        <h2 className="text-3xl font-medium text-neutral-100">
          All time Fargo
        </h2>
        <TimeSeriesChart
          gameData={gameData}
          dataName="Fargo Data"
          height="100%"
        />
      </div>
      <div className="grid h-[28rem] min-w-0 grid-rows-[auto_minmax(0_,1fr)] gap-y-4 text-neutral-50 lg:h-auto lg:max-h-full">
        <h2 className="text-3xl font-medium text-neutral-100">
          Player Comparison
        </h2>
        <PlayerComparison currentPlayerId={playerId} />
      </div>
    </div>
  );
};

export default ProfileCharts;
