import { QueryTypes } from "sequelize";

import { type HofPlayer, hofPlayer } from "@common/types";
import { PlayerModel } from "@server/models";
import dbConf from "@server/utils/dbConf";

type HofStat =
  | "peakElo"
  | "winStreak"
  | "winPercentage"
  | "gamesPlayed"
  | "undertableWins"
  | "gamesInOneDay";

type HallOfFame = Partial<Record<HofStat, HofPlayer>>;

const formatStat = (stat: HofStat, value: number): string | number => {
  if (stat === "peakElo") return value.toFixed(2);
  if (stat === "winPercentage") return `${value.toFixed(1)}%`;
  return value;
};

interface HofRow {
  stat: HofStat;
  playerId: number;
  value: number;
}

const selectRows = (sql: string) =>
  dbConf.sequelize.query<HofRow>(sql, { type: QueryTypes.SELECT });

const TOTALS_QUERY = `--sql
  WITH totals AS (
    SELECT
      player_id,
      SUM(games) AS games,
      SUM(wins) AS wins,
      SUM(undertable_wins) AS undertable_wins,
      MAX(peak_elo) AS peak_elo
    FROM (
      SELECT winner_id AS player_id, COUNT(*) AS games, COUNT(*) AS wins,
        COUNT(*) FILTER (WHERE under_table) AS undertable_wins,
        MAX(winner_elo_after) AS peak_elo
      FROM games WHERE game_type = '8ball' GROUP BY winner_id
      UNION ALL
      SELECT loser_id, COUNT(*), 0, 0, NULL
      FROM games WHERE game_type = '8ball' GROUP BY loser_id
    ) AS sides
    GROUP BY player_id
  ),
  candidates AS (
    SELECT 'peakElo' AS stat, player_id, peak_elo AS value FROM totals
    UNION ALL
    SELECT 'winPercentage', player_id, wins * 100.0 / games
    FROM totals WHERE wins > 0 AND wins < games
    UNION ALL
    SELECT 'gamesPlayed', player_id, games FROM totals
    UNION ALL
    SELECT 'undertableWins', player_id, undertable_wins
    FROM totals WHERE undertable_wins > 0
  )

  SELECT DISTINCT ON (stat)
    stat, player_id AS "playerId", value::float AS value
  FROM candidates
  WHERE value IS NOT NULL
  ORDER BY stat, value DESC, player_id
`;

const GAMES_IN_ONE_DAY_QUERY = `--sql
  SELECT 'gamesInOneDay' AS stat, player_id AS "playerId",
    SUM(games)::float AS value
  FROM (
    SELECT winner_id AS player_id,
      (created_at AT TIME ZONE 'Europe/Helsinki')::date AS day,
      COUNT(*) AS games
    FROM games WHERE game_type = '8ball' GROUP BY 1, 2
    UNION ALL
    SELECT loser_id,
      (created_at AT TIME ZONE 'Europe/Helsinki')::date,
      COUNT(*)
    FROM games WHERE game_type = '8ball' GROUP BY 1, 2
  ) AS sides
  GROUP BY player_id, day
  ORDER BY value DESC, player_id
  LIMIT 1
`;

const WIN_STREAK_QUERY = `--sql
  WITH sides AS (
    SELECT id, winner_id AS player_id, true AS won
    FROM games WHERE game_type = '8ball'
    UNION ALL
    SELECT id, loser_id, false
    FROM games WHERE game_type = '8ball'
  ),
  -- Saman putken voitoilla on takanaan yhtä monta tappiota
  numbered AS (
    SELECT player_id, won,
      COUNT(*) FILTER (WHERE NOT won)
        OVER (PARTITION BY player_id ORDER BY id) AS losses_before
    FROM sides
  )

  SELECT 'winStreak' AS stat, player_id AS "playerId", COUNT(*)::float AS value
  FROM numbered
  WHERE won
  GROUP BY player_id, losses_before
  ORDER BY value DESC, player_id
  LIMIT 1
`;

/**
 * The record holder of each hall of fame stat, 8-ball only. The player with
 * the smaller id wins a tie. A stat without any games is left out.
 */
const getHallOfFame = async (): Promise<HallOfFame> => {
  const rows = (
    await Promise.all(
      [TOTALS_QUERY, GAMES_IN_ONE_DAY_QUERY, WIN_STREAK_QUERY].map(selectRows),
    )
  ).flat();

  const players = await PlayerModel.findAll({
    where: { id: rows.map((row) => row.playerId) },
  });
  const playersById = new Map(players.map((p) => [p.id, p.toJSON()]));

  return Object.fromEntries(
    rows.map(({ stat, playerId, value }) => [
      stat,
      hofPlayer.parse({
        ...playersById.get(playerId),
        hofStat: formatStat(stat, value),
      }),
    ]),
  );
};

export { getHallOfFame, type HofStat };
