import { Op } from "sequelize";

import type { CreateGameType, Season } from "@common/types";
import { getScoreChange } from "@common/utils/gameStats";
import { getPlayerById, updatePlayerById } from "@server/db/players";
import { GameModel, PlayerModel } from "@server/models";

import { getCurrentSeason } from "../seasons";
import {
  getGameCountForPlayer,
  getSeasonGameCountForPlayer,
} from "./derivatives";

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

const createGame = async (game: CreateGameType): Promise<GameModel> => {
  const playerInfo = await getPlayerInfoForNewGameOrThrow(game);

  const effects = calculateNewGameEffects(game, playerInfo);

  const createdGame = await GameModel.scope("withTime").create(
    effects.createdGameObject,
    {
      include: [
        { model: PlayerModel, as: "winner" },
        { model: PlayerModel, as: "loser" },
      ],
    },
  );

  await Promise.all([
    updatePlayerById(effects.createdGameObject.winnerId, {
      ...effects.winnerUpdateInfo,
    }),
    updatePlayerById(effects.createdGameObject.loserId, {
      ...effects.loserUpdateInfo,
    }),
  ]);

  return createdGame;
};

const getPlayerInfoForNewGameOrThrow = async (game: CreateGameType) => {
  const { winnerId, loserId } = game;

  const [winner, loser, winnerGames, loserGames] = await Promise.all([
    getPlayerById(winnerId),
    getPlayerById(loserId),
    getGameCountForPlayer(winnerId, game.gameType),
    getGameCountForPlayer(loserId, game.gameType),
  ]);

  const currentSeason = await getCurrentSeason();
  const [winnerSeasonGames, loserSeasonGames] =
    currentSeason != null
      ? await Promise.all([
          getSeasonGameCountForPlayer(winnerId, currentSeason.id, game.gameType),
          getSeasonGameCountForPlayer(loserId, currentSeason.id, game.gameType),
        ])
      : [null, null];

  if (!winner) throw Error(`Player with id ${game.winnerId} not found`);
  if (!loser) throw Error(`Player with id ${game.loserId} not found`);

  return {
    winner,
    loser,
    winnerGames,
    winnerSeasonGames,
    loserGames,
    loserSeasonGames,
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
    ? { nineBallElo: winnerEloAfter, nineBallLatestSeasonId: currentSeason?.id ?? null, nineBallSeasonElo: winnerSeasonEloAfter }
    : { elo: winnerEloAfter, latestSeasonId: currentSeason?.id ?? null, seasonElo: winnerSeasonEloAfter };
  const loserUpdateInfo = isNineBall
    ? { nineBallElo: loserEloAfter, nineBallLatestSeasonId: currentSeason?.id ?? null, nineBallSeasonElo: loserSeasonEloAfter }
    : { elo: loserEloAfter, latestSeasonId: currentSeason?.id ?? null, seasonElo: loserSeasonEloAfter };
  return { createdGameObject, winnerUpdateInfo, loserUpdateInfo };
};

const removeLatestGame = async (
  gameType: CreateGameType["gameType"] = "8ball",
): Promise<GameModel> => {
  const latest = await GameModel.findOne({
    where: { gameType },
    order: [["createdAt", "DESC"]],
  });

  const winnerLatest = await GameModel.findOne({
    where: {
      [Op.and]: [
        { winnerId: latest?.winnerId },
        { seasonId: { [Op.ne]: null } },
        { gameType },
      ],
    },
    order: [["createdAt", "DESC"]],
  });

  const loserLatest = await GameModel.findOne({
    where: {
      [Op.and]: [{ loserId: latest?.loserId }, { seasonId: { [Op.ne]: null } }],
      gameType,
    },
    order: [["createdAt", "DESC"]],
  });

  if (!latest) throw Error("No games in database");

  // Delete the game and remove update player players' elos
  await Promise.all([
    GameModel.destroy({
      where: {
        id: latest.id,
      },
    }),
    updatePlayerById(latest.winnerId, latest.gameType === "9ball" ? {
      nineBallElo: latest.winnerEloBefore,
      nineBallSeasonElo: latest.winnerSeasonEloBefore <= 0 ? 400 : latest.winnerSeasonEloBefore,
      nineBallLatestSeasonId: winnerLatest?.seasonId ?? null,
    } : {
      elo: latest.winnerEloBefore,
      seasonElo:
        latest.winnerSeasonEloBefore <= 0 ? 400 : latest.winnerSeasonEloBefore,
      latestSeasonId: winnerLatest?.seasonId ?? null,
    }),
    updatePlayerById(latest.loserId, latest.gameType === "9ball" ? {
      nineBallElo: latest.loserEloBefore,
      nineBallSeasonElo: latest.loserSeasonEloBefore,
      nineBallLatestSeasonId: loserLatest?.seasonId ?? null,
    } : {
      elo: latest.loserEloBefore,
      seasonElo: latest.loserSeasonEloBefore,
      latestSeasonId: loserLatest?.seasonId ?? null,
    }),
  ]);

  return latest;
};

export {
  removeLatestGame,
  createGame,
  getPlayerOrderedGames,
  getLatestGames,
  calculateNewGameEffects,
  getGameCount,
};
