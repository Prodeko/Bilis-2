import { MainHeader } from "@components/ui/Header/Main";
import { getRecentGamesByType } from "@server/db/games/derivatives";
import { getFormattedPlayers } from "@server/db/players/derivatives";

import HomeLayout from "../HomeLayout";

export default async function NineBallPage({ searchParams }: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const seasonal = searchParams?.seasonal === "true";
  const [players, recentGames] = await Promise.all([
    getFormattedPlayers(20, seasonal, "9ball"),
    getRecentGamesByType("9ball", 100),
  ]);
  return (
    <div tabIndex={-1} className="grid h-screen grid-rows-[auto_minmax(0,_1fr)]">
      <MainHeader seasonal={seasonal} title="9-ball" />
      <HomeLayout
        leaderboard={players}
        recentPlayers={players}
        recentGames={recentGames}
        gameType="9ball"
      />
    </div>
  );
}

export const dynamic = "force-dynamic";
