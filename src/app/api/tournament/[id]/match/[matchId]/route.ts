import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { createGame } from "@server/db/games";
import { TournamentMatchModel, TournamentModel } from "@server/models";

type Context = { params: { id: string; matchId: string } };

export async function POST(req: Request, { params }: Context) {
  const tournamentId = Number(params.id);
  const matchId = Number(params.matchId);
  const { winnerId } = await req.json() as { winnerId?: number };
  const match = await TournamentMatchModel.findOne({ where: { id: matchId, tournamentId } });
  if (!match || !match.playerOneId || !match.playerTwoId || match.winnerId) {
    return NextResponse.json({ error: "Tätä ottelua ei voi kirjata." }, { status: 400 });
  }
  if (winnerId !== match.playerOneId && winnerId !== match.playerTwoId) {
    return NextResponse.json({ error: "Voittajan pitää olla ottelun pelaaja." }, { status: 400 });
  }
  const loserId = winnerId === match.playerOneId ? match.playerTwoId : match.playerOneId;
  try {
    await createGame({ winnerId, loserId, gameType: "9ball", underTable: false });
  } catch {
    return NextResponse.json({ error: "Pelin tallennus epäonnistui." }, { status: 500 });
  }
  await match.update({ winnerId });
  const next = await TournamentMatchModel.findOne({
    where: { tournamentId, round: match.round + 1, matchNumber: Math.floor(match.matchNumber / 2) },
  });
  if (next) {
    const siblingMatch = await TournamentMatchModel.findOne({
      where: {
        tournamentId,
        round: match.round,
        matchNumber: match.matchNumber % 2 === 0 ? match.matchNumber + 1 : match.matchNumber - 1,
      },
    });
    const siblingSubtreeIsEmpty = !siblingMatch?.playerOneId && !siblingMatch?.playerTwoId;
    const playerOneId = match.matchNumber % 2 === 0 ? winnerId : next.playerOneId;
    const playerTwoId = match.matchNumber % 2 === 1 ? winnerId : next.playerTwoId;
    const byeWinner = siblingSubtreeIsEmpty ? playerOneId ?? playerTwoId : null;
    await next.update({ playerOneId, playerTwoId, winnerId: byeWinner });
    if (byeWinner) await advanceBye(tournamentId, match.round + 1, next.matchNumber, byeWinner);
  } else {
    await TournamentModel.update({ status: "complete" }, { where: { id: tournamentId } });
  }
  revalidatePath("/tournaments");
  revalidatePath("/9-ball");
  return NextResponse.json({ ok: true });
}

async function advanceBye(tournamentId: number, round: number, matchNumber: number, winnerId: number) {
  const next = await TournamentMatchModel.findOne({ where: { tournamentId, round: round + 1, matchNumber: Math.floor(matchNumber / 2) } });
  if (!next) {
    await TournamentModel.update({ status: "complete" }, { where: { id: tournamentId } });
    return;
  }
  const sibling = await TournamentMatchModel.findOne({ where: {
    tournamentId,
    round,
    matchNumber: matchNumber % 2 === 0 ? matchNumber + 1 : matchNumber - 1,
  } });
  if (sibling?.playerOneId || sibling?.playerTwoId) return;
  const playerOneId = matchNumber % 2 === 0 ? winnerId : next.playerOneId;
  const playerTwoId = matchNumber % 2 === 1 ? winnerId : next.playerTwoId;
  const byeWinner = playerOneId ?? playerTwoId;
  await next.update({ playerOneId, playerTwoId, winnerId: byeWinner });
  if (byeWinner) await advanceBye(tournamentId, round + 1, next.matchNumber, byeWinner);
}
