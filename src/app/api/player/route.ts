import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { newPlayer, player } from "@common/types";
import {
  PlayerExistsError,
  createPlayer,
  searchPlayers,
} from "@server/db/players";

export async function GET(req: NextRequest) {
  const limit = 20;

  const searchParams = req.nextUrl.searchParams;
  const query = searchParams.get("query");
  const searchString = z.string().parse(query);

  const players = await searchPlayers(searchString, limit).then((players) =>
    players.map((player) => player.toJSON()),
  );
  const parsedPlayers = player.array().parse(players);
  return NextResponse.json(parsedPlayers);
}

export async function POST(req: NextRequest) {
  const playerData = await req.json();
  const parsed = newPlayer.safeParse(playerData);
  if (!parsed.success)
    return NextResponse.json({ error: "Check the details" }, { status: 400 });
  try {
    return NextResponse.json(await createPlayer(parsed.data));
  } catch (error) {
    if (!(error instanceof PlayerExistsError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
}

export const dynamic = "force-dynamic";
