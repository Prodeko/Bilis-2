import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import {
  type AddedGameResponse,
  createGameType,
  id as idParser,
} from "@common/types";
import {
  NotLatestGameError,
  createGame,
  removeLatestGame,
} from "@server/db/games";
import { formatRecentGame } from "@server/db/games/derivatives";
import { clearExpiredSeasonRewards, getPlayerById } from "@server/db/players";

export async function POST(req: Request) {
  const json = await req.json();
  const parsed = createGameType.safeParse(json);
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message },
      { status: 400 },
    );
  const game = await createGame(parsed.data);
  await clearExpiredSeasonRewards();
  const jsonGame = formatRecentGame(game);
  const [winner, loser] = await Promise.all([
    getPlayerById(game.winnerId),
    getPlayerById(game.loserId),
  ]);
  revalidatePath("/stats");
  revalidatePath("/9-ball");

  return NextResponse.json({
    recentGame: jsonGame,
    winner: winner?.toJSON(),
    loser: loser?.toJSON(),
  } as AddedGameResponse);
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const gameType = searchParams.get("gameType") === "9ball" ? "9ball" : "8ball";
  const expectedId = idParser.parse(Number(searchParams.get("id")));
  try {
    const removedLatestGame = await removeLatestGame(gameType, expectedId);
    await clearExpiredSeasonRewards();
    return NextResponse.json(removedLatestGame);
  } catch (error) {
    if (!(error instanceof NotLatestGameError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
}

export const dynamic = "force-dynamic";
