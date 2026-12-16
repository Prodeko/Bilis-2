import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { PlayerModel, TournamentMatchModel, TournamentModel } from "@server/models";

export async function GET() {
  const tournaments = await TournamentModel.findAll({
    order: [["createdAt", "DESC"]],
    include: [{
      model: TournamentMatchModel,
      as: "matches",
      include: [
        { model: PlayerModel, as: "playerOne" },
        { model: PlayerModel, as: "playerTwo" },
        { model: PlayerModel, as: "winner" },
      ],
    }],
  });
  return NextResponse.json(tournaments);
}

export async function POST(req: Request) {
  const body = await req.json() as { name?: string; playerIds?: number[] };
  const name = body.name?.trim();
  const playerIds = [...new Set(body.playerIds ?? [])];
  if (!name || playerIds.length < 2 || playerIds.length > 32 || playerIds.some((id) => !Number.isInteger(id) || id < 1)) {
    return NextResponse.json({ error: "Anna nimi ja valitse 2–32 eri pelaajaa." }, { status: 400 });
  }
  const players = await PlayerModel.findAll({ where: { id: playerIds } });
  if (players.length !== playerIds.length) return NextResponse.json({ error: "Pelaajaa ei löytynyt." }, { status: 400 });

  const tournament = await TournamentModel.create({ name, status: "active" });
  const size = 2 ** Math.ceil(Math.log2(playerIds.length));
  const roundCount = Math.log2(size);
  const roundMatches: TournamentMatchModel[][] = [];
  for (let round = 0; round < roundCount; round += 1) {
    const count = size / 2 ** (round + 1);
    const matches = await TournamentMatchModel.bulkCreate(Array.from({ length: count }, (_, matchNumber) => ({
      tournamentId: tournament.id,
      round: round + 1,
      matchNumber,
    })));
    roundMatches.push(matches);
  }
  const firstRound = roundMatches[0];
  for (let i = 0; i < firstRound.length; i += 1) {
    const playerOneId = playerIds[i * 2] ?? null;
    const playerTwoId = playerIds[i * 2 + 1] ?? null;
    await firstRound[i].update({ playerOneId, playerTwoId });
  }
  for (const match of firstRound) {
    const autoWinner = match.playerOneId && !match.playerTwoId
      ? match.playerOneId
      : match.playerTwoId && !match.playerOneId ? match.playerTwoId : null;
    if (autoWinner) {
      await match.update({ winnerId: autoWinner });
      await advanceWinner(roundMatches, 0, match.matchNumber, autoWinner);
    }
  }
  revalidatePath("/tournaments");
  return NextResponse.json(tournament, { status: 201 });
}

async function advanceWinner(rounds: TournamentMatchModel[][], roundIndex: number, matchNumber: number, winnerId: number) {
  const nextRound = rounds[roundIndex + 1];
  if (!nextRound) return;
  const nextMatch = nextRound[Math.floor(matchNumber / 2)];
  const siblingMatchNumber = matchNumber % 2 === 0 ? matchNumber + 1 : matchNumber - 1;
  const siblingMatch = rounds[roundIndex][siblingMatchNumber];
  const siblingSubtreeIsEmpty = !siblingMatch.playerOneId && !siblingMatch.playerTwoId;
  const playerOneId = matchNumber % 2 === 0 ? winnerId : nextMatch.playerOneId;
  const playerTwoId = matchNumber % 2 === 1 ? winnerId : nextMatch.playerTwoId;
  const autoWinner = siblingSubtreeIsEmpty
    ? playerOneId ?? playerTwoId
    : null;
  await nextMatch.update({ playerOneId, playerTwoId, winnerId: autoWinner });
  if (autoWinner) await advanceWinner(rounds, roundIndex + 1, nextMatch.matchNumber, autoWinner);
}
