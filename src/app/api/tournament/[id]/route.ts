import { id as idParser } from "@common/types";
import { deleteTournament } from "@server/db/tournaments";

import { respondWithTournaments } from "../respond";

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  return respondWithTournaments(() =>
    deleteTournament(idParser.parse(Number(params.id))),
  );
}
