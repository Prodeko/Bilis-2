import { z } from "zod";

import { BRACKET_SIZES } from "@common/utils/bracket";
import { createTournament } from "@server/db/tournaments";

import { respondWithTournaments } from "./respond";

const newTournament = z.object({
  name: z.string().trim().min(1).max(100),
  size: z
    .number()
    .refine((size) => BRACKET_SIZES.some((allowed) => allowed === size)),
});

export async function POST(req: Request) {
  return respondWithTournaments(async () => {
    const { name, size } = newTournament.parse(await req.json());
    await createTournament(name, size);
  });
}
