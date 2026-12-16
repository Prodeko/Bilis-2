import { QueryTypes } from "sequelize";

import type { ExtraAchievementStats } from "@common/utils/achievements";
import { GIANT_FARGO_GAP } from "@common/utils/achievements";
import { DEFAULT_ELO } from "@common/utils/constants";
import dbConf from "@server/utils/dbConf";

/**
 * The achievement numbers that are not part of the player stats. Fargo based
 * numbers and under table wins are 8-ball only. The busiest day and the weekly
 * streak count both game types, in Finnish time.
 */
const getExtraAchievementStats = async (
  playerId: number,
): Promise<ExtraAchievementStats> => {
  const [stats] = await dbConf.sequelize.query<ExtraAchievementStats>(
    `--sql
    WITH player_games AS (
      SELECT
        game_type,
        winner_id = :playerId AS won,
        under_table,
        loser_elo_before - winner_elo_before AS fargo_gap,
        CASE WHEN winner_id = :playerId
          THEN winner_elo_after ELSE loser_elo_after
        END AS fargo_after,
        created_at AT TIME ZONE 'Europe/Helsinki' AS played_at
      FROM games
      WHERE winner_id = :playerId OR loser_id = :playerId
    ),
    days AS (
      SELECT COUNT(*) AS games FROM player_games GROUP BY played_at::date
    ),
    weeks AS (
      SELECT DISTINCT date_trunc('week', played_at)::date AS week
      FROM player_games
    ),
    -- Peräkkäisillä viikoilla viikko miinus järjestysnumero on sama päivä
    week_streaks AS (
      SELECT COUNT(*) AS weeks
      FROM (
        SELECT week - 7 * (ROW_NUMBER() OVER (ORDER BY week))::int AS streak
        FROM weeks
      ) AS numbered_weeks
      GROUP BY streak
    ),
    finals AS (
      SELECT DISTINCT ON (tournament_id) tournament_id, winner_id
      FROM tournament_matches
      ORDER BY tournament_id, round DESC
    )

    SELECT
      COUNT(*) FILTER (
        WHERE game_type = '8ball' AND won AND under_table
      )::int AS "underTableWins",
      COUNT(*) FILTER (
        WHERE game_type = '8ball' AND won AND fargo_gap >= :giantGap
      )::int AS "giantWins",
      GREATEST(
        MAX(fargo_after) FILTER (WHERE game_type = '8ball'), :defaultElo
      )::float AS "peakFargo",
      COUNT(*) FILTER (WHERE game_type = '9ball' AND won)::int
        AS "nineBallWins",
      COALESCE((SELECT MAX(games) FROM days), 0)::int AS "mostGamesInDay",
      COALESCE((SELECT MAX(weeks) FROM week_streaks), 0)::int
        AS "longestWeekStreak",
      (
        SELECT COUNT(*)
        FROM finals
        JOIN tournaments ON tournaments.id = finals.tournament_id
        WHERE tournaments.status = 'complete' AND finals.winner_id = :playerId
      )::int AS "tournamentWins"
    FROM player_games
  `,
    {
      type: QueryTypes.SELECT,
      replacements: {
        playerId,
        giantGap: GIANT_FARGO_GAP,
        defaultElo: DEFAULT_ELO,
      },
    },
  );
  if (!stats) throw new Error("Achievement stats query returned no rows");
  return stats;
};

export { getExtraAchievementStats };
