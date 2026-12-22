import { Op, QueryTypes, Sequelize, type Transaction } from "sequelize";

import { type NewPlayer, type Player, newPlayer, player } from "@common/types";
import { permutator } from "@common/utils/helperFunctions";
import { REWARDS } from "@common/utils/rewards";
import { PlayerModel } from "@server/models";
import dbConf from "@server/utils/dbConf";

import { withLock } from "../lock";
import { getCurrentSeason } from "../seasons";

const SEASON_REWARD_IDS = REWARDS.filter(
  (reward) => reward.kind === "animatedEmojiId" && reward.onlyWhileUnlocked,
).map((reward) => reward.id);

/** A player with the same first name, last name and nickname exists. */
export class PlayerExistsError extends Error {}

const createPlayer = async (player: NewPlayer): Promise<PlayerModel> => {
  const parsedPlayer = newPlayer.parse(player);
  const newPlayerWithElo = {
    ...parsedPlayer,
    elo: 400,
  };
  const sameText = (column: string, value: string) =>
    Sequelize.where(
      Sequelize.fn("lower", Sequelize.fn("trim", Sequelize.col(column))),
      value.trim().toLowerCase(),
    );

  return withLock("newPlayer", async (transaction) => {
    const existing = await PlayerModel.findOne({
      where: {
        [Op.and]: [
          sameText("first_name", parsedPlayer.firstName),
          sameText("last_name", parsedPlayer.lastName),
          sameText("nickname", parsedPlayer.nickname),
        ],
      },
      transaction,
    });
    if (existing) throw new PlayerExistsError("This player already exists");
    return PlayerModel.create(newPlayerWithElo, { transaction });
  });
};

const getPlayerById = async (
  id: number,
  transaction?: Transaction,
): Promise<PlayerModel | null> => PlayerModel.findByPk(id, { transaction });

const getRandomPlayer = (): Promise<PlayerModel | null> =>
  PlayerModel.findOne({
    order: dbConf.sequelize.random(),
    where: {
      motto: {
        [Op.ne]: "",
      },
    },
  });

const updatePlayerById = async (
  id: number,
  data: Partial<Player>,
  transaction?: Transaction,
): Promise<PlayerModel> => {
  const player = await getPlayerById(id, transaction);
  if (!player) throw Error(`Player with id ${id} not found`);
  if ("id" in data) throw Error("Updating player id is not allowed");
  const updated = await player.update(data, { transaction });
  return updated;
};

//WARNING!! Only use in dev, destroys everything in database
const clearPlayersDEV = () =>
  PlayerModel.destroy({
    where: {},
    truncate: true,
    cascade: true,
  });

const getPlayers = async (
  amount?: number,
  seasonal?: boolean,
  gameType: "8ball" | "9ball" = "8ball",
): Promise<PlayerModel[]> => {
  const season = seasonal ? await getCurrentSeason() : null;
  // Kausien välissä kausilista on tyhjä
  if (seasonal && !season) return [];
  const ratingColumn =
    gameType === "9ball"
      ? seasonal
        ? "nineBallSeasonElo"
        : "nineBallElo"
      : seasonal
        ? "seasonElo"
        : "elo";
  return PlayerModel.findAll({
    limit: amount,
    order: [[ratingColumn, "DESC"]],
    where: seasonal
      ? gameType === "9ball"
        ? { nineBallLatestSeasonId: season?.id }
        : { latestSeasonId: season?.id }
      : undefined,
  });
};

const getSeasonTopTenIds = async (): Promise<number[]> => {
  const season = await getCurrentSeason();
  if (!season) return [];

  const topPlayers = await PlayerModel.findAll({
    attributes: ["id"],
    where: { latestSeasonId: season.id },
    order: [
      ["seasonElo", "DESC"],
      ["id", "ASC"],
    ],
    limit: 10,
  });

  return topPlayers.map((player) => player.id);
};

/**
 * The player's place in the current season, 1 is the best. Null when the
 * player has no games this season. Ties go to the smaller id, the same way
 * as in getSeasonTopTenIds.
 */
const getSeasonRank = async (playerId: number): Promise<number | null> => {
  const [season, player] = await Promise.all([
    getCurrentSeason(),
    getPlayerById(playerId),
  ]);
  if (!season || player?.latestSeasonId !== season.id) return null;

  const playersAhead = await PlayerModel.count({
    where: {
      latestSeasonId: season.id,
      [Op.or]: [
        { seasonElo: { [Op.gt]: player.seasonElo } },
        { seasonElo: player.seasonElo, id: { [Op.lt]: playerId } },
      ],
    },
  });
  return playersAhead + 1;
};

// Top 10 -palkinto on käytössä vain niin kauan kuin pelaaja on listalla.
// Kutsutaan aina, kun kauden järjestys voi muuttua.
const clearExpiredSeasonRewards = async (): Promise<void> => {
  const topTenIds = await getSeasonTopTenIds();
  await PlayerModel.update(
    { animatedEmojiId: null },
    {
      where: {
        animatedEmojiId: SEASON_REWARD_IDS,
        ...(topTenIds.length > 0 ? { id: { [Op.notIn]: topTenIds } } : {}),
      },
      silent: true,
    },
  );
};

const getLatestPlayers = async (
  nofPlayers: number,
  seasonal = false,
): Promise<Player[]> => {
  const response = (await dbConf.sequelize.query(
    `--sql
    WITH combined_players AS (
      SELECT 
        winner_id as player_id, 
        MAX(created_at) as last_game_time
      FROM games 
      WHERE game_type = '8ball'
      GROUP BY winner_id

      UNION ALL

      SELECT 
        loser_id as player_id, 
        MAX(created_at) as last_game_time
      FROM games 
      WHERE game_type = '8ball'
      GROUP BY loser_id
    ),

    recent_players AS (
      SELECT player_id, MAX(last_game_time) as last_game_played
      FROM combined_players
      GROUP BY player_id
      ORDER BY last_game_played DESC 
      LIMIT ${nofPlayers}
    )

    SELECT 
      players.id,
      players.first_name as "firstName", 
      players.last_name as "lastName", 
      players.nickname,
      players.emoji,
      players.nickname_style_id as "nicknameStyleId",
      players.animated_emoji_id as "animatedEmojiId",
      players.background_id as "backgroundId",
      players.motto,
      ${
        seasonal
          ? `
      CASE 
        WHEN players.season_elo IS NULL THEN 400
        WHEN players.season_elo <= 0 THEN 400
        ELSE players.season_elo
      END
      `
          : "players.elo"
      } as "elo",
      players.season_elo as "seasonElo",
      players.latest_season_id as "latestSeasonId"
    FROM recent_players
    JOIN players
    ON players.id = recent_players.player_id
  `,
    { type: QueryTypes.SELECT },
  )) as Player[];
  return player.array().parse(response);
};

const SEARCH_COLUMNS = ["first_name", "last_name", "nickname", "id"];

// True when every word of the query starts the player's first name, last
// name, nickname or id, e.g. "mik uus" for Mikael Uusitalo or "123" for id 123
const matchesEveryWord = (player: PlayerModel, words: string[]) => {
  const fields = [player.firstName, player.lastName, player.nickname, player.id]
    .filter((field) => field !== null && field !== undefined)
    .map((field) => String(field).toLowerCase());
  return words.every((word) =>
    fields.some((field) => field.startsWith(word.toLowerCase())),
  );
};

// Finds players whose names, nickname and id, joined in any order, contain the
// query with spaces as wildcards ("mikael uusitalo" finds Mikael Uusitalo).
// Players where every word starts one of those fields come first, so typing a
// full name or an id puts that player at the top.
const searchPlayers = async (
  query: string,
  limit?: number,
): Promise<PlayerModel[]> => {
  const options = permutator(SEARCH_COLUMNS).map((perm) =>
    Sequelize.where(
      Sequelize.fn("concat", ...perm.map((col) => Sequelize.col(col))),
      {
        [Op.iLike]: `%${query.replaceAll(" ", "%")}%`,
      },
    ),
  );

  // No limit here: the sort below has to see every match before the cut
  const players = await PlayerModel.findAll({
    where: { [Op.or]: options },
  });

  const words = query.split(" ").filter((word) => word.length > 0);
  const precise = players.filter((player) => matchesEveryWord(player, words));
  const rest = players.filter((player) => !matchesEveryWord(player, words));
  return [...precise, ...rest].slice(0, limit);
};

export {
  clearExpiredSeasonRewards,
  clearPlayersDEV,
  createPlayer,
  getLatestPlayers,
  getPlayerById,
  getPlayers,
  getRandomPlayer,
  getSeasonRank,
  searchPlayers,
  updatePlayerById,
};
