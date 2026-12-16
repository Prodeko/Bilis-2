import type { Transaction } from "sequelize";

import {
  MIN_PLAYERS,
  SLOTS,
  type Slot,
  type Tournament,
  type TournamentStatus,
  createEmptyBracket,
  groupByRound,
  isReadyToPlay,
  settleBracket,
} from "@common/utils/bracket";
import { createGame } from "@server/db/games";
import { getPlayerById } from "@server/db/players";
import { TournamentMatchModel, TournamentModel } from "@server/models";
import dbConf from "@server/utils/dbConf";

/** The request can't be done; the message is shown to the user. */
export class TournamentError extends Error {}

const getTournaments = async (): Promise<Tournament[]> => {
  const tournaments = await TournamentModel.findAll({
    order: [["createdAt", "DESC"]],
    include: [
      {
        model: TournamentMatchModel,
        as: "matches",
        include: ["playerOne", "playerTwo", "winner"],
      },
    ],
  });
  // Sama muoto kuin rajapinnasta: päivämäärät merkkijonoina
  return JSON.parse(JSON.stringify(tournaments));
};

const createTournament = async (name: string, size: number): Promise<number> =>
  dbConf.sequelize.transaction(async (transaction) => {
    const tournament = await TournamentModel.create(
      { name, status: "setup" },
      { transaction },
    );
    await TournamentMatchModel.bulkCreate(
      createEmptyBracket(size).map((position) => ({
        ...position,
        tournamentId: tournament.id,
      })),
      { transaction },
    );
    return tournament.id;
  });

// Lukitsee turnauksen, jotta kaksi yhtäaikaista muutosta ei sotke kaaviota
const changeTournament = <T>(
  id: number,
  requiredStatus: TournamentStatus,
  change: (
    tournament: TournamentModel,
    matches: TournamentMatchModel[],
    transaction: Transaction,
  ) => Promise<T>,
): Promise<T> =>
  dbConf.sequelize.transaction(async (transaction) => {
    const tournament = await TournamentModel.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!tournament) throw new TournamentError("Turnausta ei löytynyt.");
    if (tournament.status !== requiredStatus)
      throw new TournamentError(
        requiredStatus === "setup"
          ? "Turnaus on jo alkanut. Päivitä sivu."
          : "Turnaus ei ole käynnissä. Päivitä sivu.",
      );
    const matches = await TournamentMatchModel.findAll({
      where: { tournamentId: id },
      transaction,
    });
    return change(tournament, matches, transaction);
  });

const saveSettledBracket = async (
  tournament: TournamentModel,
  matches: TournamentMatchModel[],
  transaction: Transaction,
) => {
  const settled = settleBracket(matches.map((match) => match.toJSON()));
  for (const { id, playerOneId, playerTwoId, winnerId } of settled)
    await matches
      .find((match) => match.id === id)
      ?.update({ playerOneId, playerTwoId, winnerId }, { transaction });

  const final = groupByRound(settled).at(-1)?.[0];
  await tournament.update(
    { status: final?.winnerId ? "complete" : "active" },
    { transaction },
  );
};

const setSlot = async (
  tournamentId: number,
  matchId: number,
  slot: Slot,
  playerId: number | null,
): Promise<void> => {
  if (playerId !== null && !(await getPlayerById(playerId)))
    throw new TournamentError("Pelaajaa ei löytynyt.");

  await changeTournament(
    tournamentId,
    "setup",
    async (_tournament, matches, transaction) => {
      const match = matches.find(({ id }) => id === matchId);
      if (!match || match.round !== 1)
        throw new TournamentError("Paikkaa ei löytynyt.");
      const isTaken = matches.some((other) =>
        SLOTS.some(
          (key) =>
            playerId !== null &&
            other[key] === playerId &&
            !(other.id === matchId && key === slot),
        ),
      );
      if (isTaken) throw new TournamentError("Pelaaja on jo bräketissä.");
      await match.update({ [slot]: playerId }, { transaction });
    },
  );
};

const startTournament = (tournamentId: number): Promise<void> =>
  changeTournament(
    tournamentId,
    "setup",
    async (tournament, matches, transaction) => {
      const playerCount = matches
        .flatMap((match) => SLOTS.map((slot) => match[slot]))
        .filter((id) => id !== null).length;
      if (playerCount < MIN_PLAYERS)
        throw new TournamentError("Lisää vähintään kaksi pelaajaa.");
      await saveSettledBracket(tournament, matches, transaction);
    },
  );

const recordWinner = (
  tournamentId: number,
  matchId: number,
  winnerId: number,
): Promise<void> =>
  changeTournament(
    tournamentId,
    "active",
    async (tournament, matches, transaction) => {
      const match = matches.find(({ id }) => id === matchId);
      if (!match || !isReadyToPlay(match))
        throw new TournamentError("Tätä ottelua ei voi kirjata. Päivitä sivu.");
      const { playerOneId, playerTwoId } = match;
      if (winnerId !== playerOneId && winnerId !== playerTwoId)
        throw new TournamentError("Voittajan pitää olla ottelun pelaaja.");

      match.winnerId = winnerId;
      await saveSettledBracket(tournament, matches, transaction);
      // Viimeisenä: jos pelin tallennus epäonnistuu, kaavio palautuu
      await createGame(
        {
          winnerId,
          loserId: (winnerId === playerOneId
            ? playerTwoId
            : playerOneId) as number,
          gameType: "9ball",
          underTable: false,
        },
        transaction,
      );
    },
  );

const deleteTournament = (tournamentId: number): Promise<void> =>
  changeTournament(
    tournamentId,
    "setup",
    async (tournament, _matches, transaction) =>
      tournament.destroy({ transaction }),
  );

export {
  createTournament,
  deleteTournament,
  getTournaments,
  recordWinner,
  setSlot,
  startTournament,
};
