import { Op, type Transaction } from "sequelize";

import type {
  CreateGameType,
  MutualGames,
  PlayerStats,
  RecentGame,
  TimeSeriesGame,
} from "@common/types";
import { DEFAULT_ELO, ZEROTH_GAME } from "@common/utils/constants";
import {
  calculateLongestContinuousSequence,
  computeWinLossStats,
  formatIsoStringToDate,
} from "@common/utils/helperFunctions";
import { getCurrentSeason } from "@server/db/seasons";
import { GameModel, PlayerModel } from "@server/models";

import { getLatestGames, getPlayerOrderedGames } from ".";

type StatsGame = Pick<GameModel, "winnerId" | "loserId" | "seasonId">;

const computePlayerStats = (
  games: StatsGame[],
  playerId: number,
  currentSeasonId: number | undefined,
): PlayerStats => {
  const wonGames = games.filter((game) => game.winnerId === playerId).length;
  const lostGames = games.filter((game) => game.loserId === playerId).length;
  const longestWinStreak = calculateLongestContinuousSequence(
    games,
    (g) => g.winnerId === playerId,
  );
  const gamesByOpponent = new Map<number, { games: number; wins: number }>();
  for (const game of games) {
    const opponentId =
      game.winnerId === playerId ? game.loserId : game.winnerId;
    const opponentStats = gamesByOpponent.get(opponentId) ?? {
      games: 0,
      wins: 0,
    };
    opponentStats.games += 1;
    if (game.winnerId === playerId) opponentStats.wins += 1;
    gamesByOpponent.set(opponentId, opponentStats);
  }
  const rivalryStats = [...gamesByOpponent.values()];
  const mostGamesAgainstOneOpponent = Math.max(
    0,
    ...rivalryStats.map((opponent) => opponent.games),
  );
  const mostWinsAgainstOneOpponent = Math.max(
    0,
    ...rivalryStats.map((opponent) => opponent.wins),
  );

  const wonSeasonalGames = games
    .filter((game) => game.seasonId === currentSeasonId)
    .filter((game) => game.winnerId === playerId).length;
  const lostSeasonalGames = games
    .filter((game) => game.seasonId === currentSeasonId)
    .filter((game) => game.loserId === playerId).length;

  const seasonStats = computeWinLossStats(wonSeasonalGames, lostSeasonalGames);

  return {
    longestWinStreak,
    ...computeWinLossStats(wonGames, lostGames),
    uniqueOpponents: gamesByOpponent.size,
    mostGamesAgainstOneOpponent,
    mostWinsAgainstOneOpponent,
    seasonal: seasonStats,
  };
};

const getPlayerStats = async (
  playerId: number,
  gameType: CreateGameType["gameType"] = "8ball",
): Promise<PlayerStats> => {
  const [games, currentSeason] = await Promise.all([
    getPlayerOrderedGames(playerId, gameType),
    getCurrentSeason(),
  ]);
  return computePlayerStats(games, playerId, currentSeason?.id);
};

const getGameCountForPlayer = async (
  playerId: number,
  gameType: CreateGameType["gameType"] = "8ball",
  transaction?: Transaction,
): Promise<number> =>
  GameModel.count({
    where: {
      [Op.or]: [{ winnerId: playerId }, { loserId: playerId }],
      gameType,
    },
    transaction,
  });

const getSeasonGameCountForPlayer = async (
  playerId: number,
  seasonId: number,
  gameType: CreateGameType["gameType"] = "8ball",
  transaction?: Transaction,
): Promise<number> =>
  GameModel.count({
    where: {
      [Op.and]: [
        { [Op.or]: [{ winnerId: playerId }, { loserId: playerId }] },
        { seasonId },
        { gameType },
      ],
    },
    transaction,
  });

type GameWithNames = GameModel & {
  winner: Pick<PlayerModel, "firstName" | "lastName">;
  loser: Pick<PlayerModel, "firstName" | "lastName">;
};

/** Stats and chart data of a player's 8-ball games with one games query. */
const getPlayerGameData = async (
  playerId: number,
): Promise<{ stats: PlayerStats; timeSeries: TimeSeriesGame[] }> => {
  const [games, currentSeason] = await Promise.all([
    getGamesWithNames(playerId),
    getCurrentSeason(),
  ]);
  return {
    stats: computePlayerStats(games, playerId, currentSeason?.id),
    timeSeries: toTimeSeries(games, playerId),
  };
};

// Pelkät nimet ja raw, koska täydet pelaajat joka pelissä tekivät tästä hitaan
const getGamesWithNames = async (playerId: number): Promise<GameWithNames[]> =>
  (await GameModel.findAll({
    where: {
      [Op.or]: [{ winnerId: playerId }, { loserId: playerId }],
      gameType: "8ball",
    },
    include: [
      {
        model: PlayerModel,
        as: "winner",
        attributes: ["firstName", "lastName"],
      },
      {
        model: PlayerModel,
        as: "loser",
        attributes: ["firstName", "lastName"],
      },
    ],
    order: [["createdAt", "ASC"]],
    raw: true,
    nest: true,
  })) as unknown as GameWithNames[];

const toTimeSeries = (
  games: GameWithNames[],
  playerId: number,
): TimeSeriesGame[] => {
  const createTimeSeriesGame = (game: GameWithNames): TimeSeriesGame => {
    const isWinner = game.winnerId === playerId;
    const currentElo = isWinner ? game.winnerEloAfter : game.loserEloAfter;
    const currentSeasonalElo = isWinner
      ? game.winnerSeasonalEloAfter
      : game.loserSeasonalEloAfter;
    const eloDiff = isWinner
      ? game.winnerEloAfter - game.winnerEloBefore
      : game.loserEloAfter - game.loserEloBefore;
    let seasonalEloDiff;
    if (game.seasonId == null) {
      seasonalEloDiff = null;
    } else {
      seasonalEloDiff = isWinner
        ? // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          game.winnerSeasonalEloAfter! - game.winnerSeasonalEloBefore!
        : // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
          game.loserSeasonalEloAfter! - game.loserSeasonalEloBefore!;
    }
    const opponent = isWinner
      ? game.loser.firstName + " " + game.loser.lastName
      : game.winner.firstName + " " + game.winner.lastName;
    return {
      currentElo,
      opponent,
      eloDiff,
      currentSeasonalElo,
      seasonalEloDiff,
    };
  };

  return [ZEROTH_GAME, ...games.map(createTimeSeriesGame)];
};

const getMutualGamesCount = async (
  currentPlayerId: number,
  opposingPlayerId: number,
): Promise<MutualGames> => {
  const [currentPlayerGamesWon, opposingPlayerGamesWon] = await Promise.all([
    GameModel.count({
      where: {
        winnerId: currentPlayerId,
        loserId: opposingPlayerId,
        gameType: "8ball",
      },
    }),
    GameModel.count({
      where: {
        winnerId: opposingPlayerId,
        loserId: currentPlayerId,
        gameType: "8ball",
      },
    }),
  ]);
  const totalGames = currentPlayerGamesWon + opposingPlayerGamesWon;

  return {
    currentPlayerGamesWon,
    opposingPlayerGamesWon,
    totalGames,
  };
};

const getRecentGames = async (
  n = 20,
  seasonal = false,
  offset = 0,
): Promise<RecentGame[]> => {
  const recentGames = await getLatestGames(n, offset, seasonal);

  return recentGames.map((recentGame) =>
    formatRecentGame(recentGame, seasonal),
  );
};

const getRecentGamesByType = async (
  gameType: CreateGameType["gameType"],
  n = 100,
): Promise<RecentGame[]> => {
  const games = await GameModel.scope("withTime").findAll({
    where: { gameType },
    order: [["createdAt", "DESC"]],
    limit: n,
    include: [
      { model: PlayerModel, as: "winner" },
      { model: PlayerModel, as: "loser" },
    ],
  });
  return games.map((game) => formatRecentGame(game));
};

const formatRecentGame = (game: GameModel, seasonal = false): RecentGame => {
  if (!game.winner) {
    throw new Error("Error in formatting recent game: winner missing!");
  } else if (!game.loser) {
    throw new Error("Error in formatting recent game: loser missing!");
  }
  return {
    id: game.id,
    winnerId: game.winnerId,
    loserId: game.loserId,
    winnerEloBefore: seasonal
      ? game.winnerSeasonEloBefore ?? DEFAULT_ELO
      : game.winnerEloBefore,
    winnerEloAfter: seasonal ? game.winnerSeasonEloAfter : game.winnerEloAfter,
    loserEloBefore: seasonal
      ? game.loserSeasonEloBefore ?? DEFAULT_ELO
      : game.loserEloBefore,
    loserEloAfter: seasonal ? game.loserSeasonEloAfter : game.loserEloAfter,
    underTable: game.underTable,
    gameType: game.gameType ?? "8ball",
    formattedTimeString: formatIsoStringToDate(game.createdAt.toISOString()),
    winner: game.winner.toJSON(),
    loser: game.loser.toJSON(),
  };
};

// NOTE!! Only use in dev, destroys everything in database
const clearGamesDEV = (): Promise<number> =>
  GameModel.destroy({
    where: {},
    truncate: true,
    cascade: true,
  });

export {
  getPlayerStats,
  getGameCountForPlayer,
  getSeasonGameCountForPlayer,
  getPlayerGameData,
  getMutualGamesCount,
  getRecentGames,
  getRecentGamesByType,
  formatRecentGame,
  clearGamesDEV,
};
