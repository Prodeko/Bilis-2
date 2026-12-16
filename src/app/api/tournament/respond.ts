import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { TournamentError, getTournaments } from "@server/db/tournaments";

/** Runs a change and answers with the updated tournaments or a clear error. */
export const respondWithTournaments = async (
  change: () => Promise<unknown>,
) => {
  try {
    await change();
  } catch (error) {
    if (error instanceof TournamentError)
      return NextResponse.json({ error: error.message }, { status: 400 });
    if (error instanceof ZodError)
      return NextResponse.json({ error: "Tarkista tiedot." }, { status: 400 });
    console.error("Changing the tournament failed", error);
    return NextResponse.json(
      { error: "Tallennus epäonnistui. Yritä uudelleen." },
      { status: 500 },
    );
  }
  revalidatePath("/tournaments");
  return NextResponse.json(await getTournaments());
};
