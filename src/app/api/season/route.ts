import { type NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { newSeason } from "@common/types";
import { clearExpiredSeasonRewards } from "@server/db/players";
import { SeasonOverlapError, createSeason } from "@server/db/seasons";
import { isAdminRequest } from "@server/utils/adminAuth";

export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) {
    return NextResponse.json({ message: "Wrong password" }, { status: 401 });
  }
  try {
    const seasonData = await req.json();
    const parsedNewSeason = newSeason.parse(seasonData);
    const createdPlayer = await createSeason(parsedNewSeason);
    await clearExpiredSeasonRewards();
    return NextResponse.json(createdPlayer);
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: error.errors.map((e) => e.message).join(", "), error },
        {
          status: 400,
        },
      );
    }

    if (error instanceof SeasonOverlapError) {
      return NextResponse.json({ message: error.message }, { status: 409 });
    }

    return NextResponse.json(
      {
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore
        message: error?.message,
        error,
      },
      { status: 500 },
    );
  }
}

export const dynamic = "force-dynamic";
