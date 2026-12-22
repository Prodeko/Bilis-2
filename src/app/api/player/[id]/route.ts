import { type NextRequest, NextResponse } from "next/server";

import {
  id as idParser,
  player as playerParser,
  playerUpdate,
} from "@common/types";
import { REWARD_KINDS, findRewardError } from "@common/utils/rewards";
import { getPlayerStats } from "@server/db/games/derivatives";
import { getPlayerById, updatePlayerById } from "@server/db/players";
import { getPlayerProgressForId } from "@server/db/players/badges";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const id = idParser.parse(Number(params.id));
  const gameType =
    req.nextUrl.searchParams.get("gameType") === "9ball" ? "9ball" : "8ball";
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
  const parsed = playerUpdate.safeParse(playerData);
  if (!parsed.success)
    return NextResponse.json({ error: "Check the details" }, { status: 400 });
  const parsedUpdate = parsed.data;
  const choiceKeys = ["featuredBadgeId", ...REWARD_KINDS] as const;
  if (choiceKeys.some((key) => parsedUpdate[key])) {
    const [currentPlayer, progress] = await Promise.all([
      getPlayerById(id),
      getPlayerProgressForId(id),
    ]);
    const unlockedBadgeIds = progress.badges
      .filter((badge) => badge.unlocked)
      .map((badge) => badge.id);
    const { featuredBadgeId } = parsedUpdate;
    const canFeature =
      !featuredBadgeId ||
      featuredBadgeId === currentPlayer?.featuredBadgeId ||
      unlockedBadgeIds.includes(featuredBadgeId);
    const error = canFeature
      ? findRewardError(parsedUpdate, currentPlayer ?? {}, unlockedBadgeIds)
      : "Players can only feature badges they have unlocked.";
    if (error) return NextResponse.json({ error }, { status: 400 });
  }

  const updatedPlayer = (await updatePlayerById(id, parsedUpdate)).toJSON();
  const parsedUpdatedPlayer = playerParser.parse(updatedPlayer);
  return NextResponse.json(parsedUpdatedPlayer);
}

export const dynamic = "force-dynamic";
