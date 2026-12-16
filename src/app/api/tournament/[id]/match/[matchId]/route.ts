import { revalidatePath } from "next/cache";
import { z } from "zod";

import { id as idParser } from "@common/types";
import { recordWinner, setSlot, undoResult } from "@server/db/tournaments";

import { respondWithTournaments } from "../../../respond";

type Context = { params: { id: string; matchId: string } };

const parseIds = ({ params }: Context) =>
  [
    idParser.parse(Number(params.id)),
    idParser.parse(Number(params.matchId)),
  ] as const;

const slotUpdate = z.object({
  slot: z.enum(["playerOneId", "playerTwoId"]),
  playerId: idParser.nullable(),
});

// Täyttää tai tyhjentää ensimmäisen kierroksen paikan
export async function PUT(req: Request, context: Context) {
  return respondWithTournaments(async () => {
    const { slot, playerId } = slotUpdate.parse(await req.json());
    await setSlot(...parseIds(context), slot, playerId);
  });
}

// Kirjaa ottelun voittajan ja tallentaa ottelun 9-ball-pelinä
export async function POST(req: Request, context: Context) {
  return respondWithTournaments(async () => {
    const { winnerId } = z
      .object({ winnerId: idParser })
      .parse(await req.json());
    await recordWinner(...parseIds(context), winnerId);
    revalidatePath("/9-ball");
  });
}

// Peruu tuloksen ja poistaa sen 9-ball-pelin
export async function DELETE(_req: Request, context: Context) {
  return respondWithTournaments(async () => {
    await undoResult(...parseIds(context));
    revalidatePath("/9-ball");
  });
}
