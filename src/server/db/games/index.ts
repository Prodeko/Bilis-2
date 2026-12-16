import { Op, type Order, type Transaction } from "sequelize";

import type { CreateGameType, Season } from "@common/types";
import { getScoreChange } from "@common/utils/gameStats";
import { getPlayerById, updatePlayerById } from "@server/db/players";
import { GameModel, PlayerModel } from "@server/models";

import { withLock } from "../lock";
import { getCurrentSeason } from "../seasons";
import {
  getGameCountForPlayer,
  getSeasonGameCountForPlayer,
} from "./derivatives";

// Id ratkaisee, jos kahdella pelillä on sama aika
const NEWEST_FIRST: Order = [
  ["createdAt", "DESC"],
  ["id", "DESC"],
];

const getPlayerOrderedGames = async (
  playerId: number,
  gameType: CreateGameType["gameType"] = "8ball",
): Promise<GameModel[]> =>
  GameModel.findAll({
    where: {
      [Op.or]: [{ winnerId: playerId }, { loserId: playerId }],
      gameType,
    },
    order: [["createdAt", "ASC"]],
  });

const getLatestGames = async (
  n = 20,
  offset = 0,
  seasonal = false,
): Promise<GameModel[]> => {
  const season = seasonal && (await getCurrentSeason());
  if (seasonal && !season) return [];
  return GameModel.scope("withTime").findAll({
    order: [["createdAt", "DESC"]],
    include: [
      { model: PlayerModel, as: "winner" },
      { model: PlayerModel, as: "loser" },
    ],
    limit: n,
    offset: offset * n,
    where: {
      gameType: "8ball",
      ...(season ? { seasonId: season.id } : {}),
    },
  });
};

const getGameCount = async (
  gameType: CreateGameType["gameType"] = "8ball",
): Promise<number> => GameModel.count({ where: { gameType } });

const createGame = (
  game: CreateGameType,
  outerTransaction?: Transaction,
): Promise<GameModel> =>
  withLock(
    "ratings",
    async (transaction) => {
      const playerInfo = await getPlayerInfoForNewGameOrThrow(
        game,
        transaction,
      );
      const effects = calculateNewGameEffects(game, playerInfo);

      const createdGame = await GameModel.scope("withTime").create(
        effects.createdGameObject,
        {
          include: [
            { model: PlayerModel, as: "winner" },
            { model: PlayerModel, as: "loser" },
          ],
          transaction,
        },
      );
      await updatePlayerById(
        game.winnerId,
        effects.winnerUpdateInfo,
        transaction,
      );
      await updatePlayerById(
        game.loserId,
        effects.loserUpdateInfo,
        transaction,
      );

      return createdGame;
    },
    outerTransaction,
  );

const getPlayerInfoForNewGameOrThrow = async (
  { winnerId, loserId, gameType }: CreateGameType,
  transaction: Transaction,
) => {
  const winner = await getPlayerById(winnerId, transaction);
  const loser = await getPlayerById(loserId, transaction);
  if (!winner) throw Error(`Player with id ${winnerId} not found`);
  if (!loser) throw Error(`Player with id ${loserId} not found`);

  const currentSeason = await getCurrentSeason(transaction);
  const countSeasonGames = async (playerId: number) =>
    currentSeason &&
    getSeasonGameCountForPlayer(
      playerId,
      currentSeason.id,
      gameType,
      transaction,
    );

  return {
    winner,
    loser,
    winnerGames: await getGameCountForPlayer(winnerId, gameType, transaction),
    loserGames: await getGameCountForPlayer(loserId, gameType, transaction),
    winnerSeasonGames: await countSeasonGames(winnerId),
    loserSeasonGames: await countSeasonGames(loserId),
    currentSeason,
  };
};

const calculateNewGameEffects = (
  gameInfo: CreateGameType,
  playerInfo: {
    winner: PlayerModel;
    loser: PlayerModel;
    winnerGames: number;
    loserGames: number;
    winnerSeasonGames: number | null;
    loserSeasonGames: number | null;
    currentSeason: Season | null;
  },
) => {
  const {
    winner,
    loser,
    winnerGames,
    winnerSeasonGames,
    loserGames,
    loserSeasonGames,
    currentSeason,
  } = playerInfo;

  const gameType = gameInfo.gameType ?? "8ball";
  const isNineBall = gameType === "9ball";
  const winnerCurrentElo = isNineBall ? winner.nineBallElo : winner.elo;
  const loserCurrentElo = isNineBall ? loser.nineBallElo : loser.elo;
  const winnerCurrentSeasonElo = isNineBall
    ? winner.nineBallSeasonElo
    : winner.seasonElo;
  const loserCurrentSeasonElo = isNineBall
    ? loser.nineBallSeasonElo
    : loser.seasonElo;
  const winnerLatestSeasonId = isNineBall
    ? winner.nineBallLatestSeasonId
    : winner.latestSeasonId;
  const loserLatestSeasonId = isNineBall
    ? loser.nineBallLatestSeasonId
    : loser.latestSeasonId;
  const [winnerEloChange, loserEloChange] = getScoreChange(
    winnerCurrentElo,
    winnerGames,
    loserCurrentElo,
    loserGames,
  );

  const winnerEloAfter = winnerCurrentElo + winnerEloChange;
  const loserEloAfter = loserCurrentElo + loserEloChange;

  let winnerSeasonEloAfter = null;
  let loserSeasonEloAfter = null;
  let winnerSeasonElo = null;
  let loserSeasonElo = null;
  if (currentSeason != null) {
    winnerSeasonElo =
      winnerLatestSeasonId === currentSeason?.id ? winnerCurrentSeasonElo : 400;
    loserSeasonElo =
      loserLatestSeasonId === currentSeason?.id ? loserCurrentSeasonElo : 400;

    // TODO fix types: (winnerSeasonGames and loserSeasonGames are non-null when currentSeason is non-null)
    const [winnerEloChange, loserEloChange] = getScoreChange(
      winnerSeasonElo,
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      winnerSeasonGames!,
      loserSeasonElo,
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      loserSeasonGames!,
    );

    winnerSeasonEloAfter = winnerSeasonElo + winnerEloChange;
    loserSeasonEloAfter = loserSeasonElo + loserEloChange;
  }

  // ------------------------
  const createdGameObject = {
    winnerId: gameInfo.winnerId,
    winnerEloBefore: winnerCurrentElo,
    winnerEloAfter,
    winnerSeasonEloBefore: winnerSeasonElo,
    winnerSeasonEloAfter: winnerSeasonEloAfter,

    loserId: gameInfo.loserId,
    loserEloBefore: loserCurrentElo,
    loserEloAfter,
    loserSeasonEloBefore: loserSeasonElo,
    loserSeasonEloAfter: loserSeasonEloAfter,

    underTable: gameInfo.underTable,
    seasonId: currentSeason?.id ?? null,
    ...(isNineBall ? { gameType } : {}),
  };

  const winnerUpdateInfo = isNineBall
    ? {
        nineBallElo: winnerEloAfter,
        nineBallLatestSeasonId: currentSeason?.id ?? null,
        nineBallSeasonElo: winnerSeasonEloAfter,
      }
    : {
        elo: winnerEloAfter,
        latestSeasonId: currentSeason?.id ?? null,
        seasonElo: winnerSeasonEloAfter,
      };
  const loserUpdateInfo = isNineBall
    ? {
        nineBallElo: loserEloAfter,
        nineBallLatestSeasonId: currentSeason?.id ?? null,
        nineBallSeasonElo: loserSeasonEloAfter,
      }
    : {
        elo: loserEloAfter,
        latestSeasonId: currentSeason?.id ?? null,
        seasonElo: loserSeasonEloAfter,
      };
  return { createdGameObject, winnerUpdateInfo, loserUpdateInfo };
};

/** The game to remove is no longer the latest one. */
export class NotLatestGameError extends Error {}

// Pelaajan kausitiedot sellaisina kuin hänen viimeisin pelinsä ne jätti
const getSeasonStateFromGames = async (
  playerId: number,
  gameType: "8ball" | "9ball",
  transaction: Transaction,
) => {
  const game = await GameModel.findOne({
    where: {
      [Op.or]: [{ winnerId: playerId }, { loserId: playerId }],
      gameType,
    },
    order: NEWEST_FIRST,
    transaction,
  });
  if (!game) return { seasonId: null, seasonElo: null };
  return {
    seasonId: game.seasonId,
    seasonElo:
      game.winnerId === playerId
        ? game.winnerSeasonEloAfter
        : game.loserSeasonEloAfter,
  };
};

/**
 * Removes the latest game and returns both players to what they were before
 * it. With expectedId nothing is removed unless that game is still the latest,
 * so a repeated request can't take another game with it.
 */
const removeLatestGame = (
  gameType: "8ball" | "9ball" = "8ball",
  expectedId?: number,
  outerTransaction?: Transaction,
): Promise<GameModel> =>
  withLock(
    "ratings",
    async (transaction) => {
      const latest = await GameModel.findOne({
        where: { gameType },
        order: NEWEST_FIRST,
        transaction,
      });
      if (expectedId !== undefined && latest?.id !== expectedId)
        throw new NotLatestGameError("The latest game has changed");
      if (!latest) throw Error("No games in database");

      await GameModel.destroy({ where: { id: latest.id }, transaction });

      for (const [playerId, eloBefore] of [
        [latest.winnerId, latest.winnerEloBefore],
        [latest.loserId, latest.loserEloBefore],
      ] as const) {
        const { seasonId, seasonElo } = await getSeasonStateFromGames(
          playerId,
          gameType,
          transaction,
        );
        await updatePlayerById(
          playerId,
          gameType === "9ball"
            ? {
                nineBallElo: eloBefore,
                nineBallSeasonElo: seasonElo,
                nineBallLatestSeasonId: seasonId,
              }
            : { elo: eloBefore, seasonElo, latestSeasonId: seasonId },
          transaction,
        );
      }

      return latest;
    },
    outerTransaction,
  );

export {
  removeLatestGame,
  createGame,
  getPlayerOrderedGames,
  getLatestGames,
  calculateNewGameEffects,
  getGameCount,
};
