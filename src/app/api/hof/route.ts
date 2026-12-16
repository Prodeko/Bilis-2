import { NextResponse } from "next/server";

import { getHallOfFame } from "@server/db/players/hofQueries";

export async function GET() {
  const hof = await getHallOfFame();

  return NextResponse.json([
    hof.peakElo,
    hof.winStreak,
    hof.winPercentage,
    hof.gamesPlayed,
    hof.undertableWins,
    hof.gamesInOneDay,
  ]);
}

export const dynamic = "force-dynamic";
