import { type NextRequest, NextResponse } from "next/server";

import {
  id as idParser,
  player as playerParser,
  playerUpdate,
} from "@common/types";
import { getPlayerStats } from "@server/db/games/derivatives";
import { getPlayerById, updatePlayerById } from "@server/db/players";
import { getPlayerProgressForId } from "@server/db/players/badges";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const id = idParser.parse(Number(params.id));
  const gameType = req.nextUrl.searchParams.get("gameType") === "9ball" ? "9ball" : "8ball";
  const [player, playerStats] = await Promise.all([
    getPlayerById(id),
    getPlayerStats(id, gameType),
  ]);
  const parsedPlayer = playerParser.parse(player?.toJSON());
  if (parsedPlayer && gameType === "9ball") {
    parsedPlayer.elo = parsedPlayer.nineBallElo ?? 400;
    parsedPlayer.seasonElo = parsedPlayer.nineBallSeasonElo;
    parsedPlayer.latestSeasonId = parsedPlayer.nineBallLatestSeasonId;
  }
  return NextResponse.json({
    ...parsedPlayer,
    ...playerStats,
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: number } },
) {
  const id = idParser.parse(Number(params.id));

  const playerData = await req.json();
  const parsedUpdate = playerUpdate.parse(playerData);
  if (
    parsedUpdate.featuredBadgeId !== undefined &&
    parsedUpdate.featuredBadgeId !== null
  ) {
    const currentPlayer = await getPlayerById(id);
    const isAlreadyFeatured =
      currentPlayer?.featuredBadgeId === parsedUpdate.featuredBadgeId;
    const isUnlocked = (await getPlayerProgressForId(id)).badges.some(
      (badge) =>
        badge.id === parsedUpdate.featuredBadgeId && badge.unlocked,
    );
    if (!isAlreadyFeatured && !isUnlocked) {
      return NextResponse.json(
        { error: "Players can only feature badges they have unlocked." },
        { status: 400 },
      );
    }
  }

  const updatedPlayer = (
    await updatePlayerById(id, parsedUpdate)
  ).toJSON();
  const parsedUpdatedPlayer = playerParser.parse(updatedPlayer);
  return NextResponse.json(parsedUpdatedPlayer);
}

export const dynamic = "force-dynamic";
