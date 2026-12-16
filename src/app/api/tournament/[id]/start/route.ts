import { id as idParser } from "@common/types";
import { startTournament } from "@server/db/tournaments";

import { respondWithTournaments } from "../../respond";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  return respondWithTournaments(() =>
    startTournament(idParser.parse(Number(params.id))),
  );
}
