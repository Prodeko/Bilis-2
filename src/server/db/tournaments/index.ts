import { Op, type Transaction } from "sequelize";

import {
  MIN_PLAYERS,
  SLOTS,
  type Slot,
  type Tournament,
  type TournamentStatus,
  createEmptyBracket,
  getLatestResult,
  groupByRound,
  isReadyToPlay,
  settleBracket,
} from "@common/utils/bracket";
import {
  NotLatestGameError,
  createGame,
  removeLatestGame,
} from "@server/db/games";
import { getPlayerById } from "@server/db/players";
import {
  GameModel,
  TournamentMatchModel,
  TournamentModel,
} from "@server/models";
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
  allowedStatuses: TournamentStatus[],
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
    if (!allowedStatuses.includes(tournament.status))
      throw new TournamentError(
        allowedStatuses[0] === "setup"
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
    ["setup"],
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
    ["setup"],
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
    ["active"],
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

/**
 * Takes back the latest result of the tournament together with its 9-ball
 * game. The match id makes sure a repeated request can't undo another result.
 */
const undoResult = (tournamentId: number, matchId: number): Promise<void> =>
  changeTournament(
    tournamentId,
    ["active", "complete"],
    async (tournament, matches, transaction) => {
      const match = getLatestResult(matches);
      if (!match || match.id !== matchId)
        throw new TournamentError(
          "Vain viimeisimmän tuloksen voi perua. Päivitä sivu.",
        );

      const { playerOneId, playerTwoId, winnerId } = match;
      // Peli tallennetaan heti tuloksen jälkeen. Se puuttuu, jos se on jo
      // poistettu 9-ball-sivulta, ja silloin perutaan pelkkä tulos.
      const game = await GameModel.findOne({
        where: {
          gameType: "9ball",
          winnerId,
          loserId: winnerId === playerOneId ? playerTwoId : playerOneId,
          createdAt: { [Op.gte]: match.updatedAt },
        },
        order: [["createdAt", "ASC"]],
        transaction,
      });

      match.winnerId = null;
      await saveSettledBracket(tournament, matches, transaction);
      if (!game) return;
      try {
        await removeLatestGame("9ball", game.id, transaction);
      } catch (error) {
        if (!(error instanceof NotLatestGameError)) throw error;
        throw new TournamentError(
          "Tuloksen jälkeen on pelattu muita 9-ball-pelejä. Poista ne ensin 9-ball-sivulta.",
        );
      }
    },
  );

const deleteTournament = (tournamentId: number): Promise<void> =>
  changeTournament(
    tournamentId,
    ["setup", "active"],
    async (tournament, matches, transaction) => {
      if (getLatestResult(matches))
        throw new TournamentError(
          "Turnauksessa on jo tuloksia. Peru ne ensin.",
        );
      await tournament.destroy({ transaction });
    },
  );

export {
  createTournament,
  deleteTournament,
  getTournaments,
  recordWinner,
  setSlot,
  startTournament,
  undoResult,
};
