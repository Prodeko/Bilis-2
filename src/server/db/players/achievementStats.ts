import { QueryTypes } from "sequelize";

import type {
  ExtraAchievementStats,
  PeriodStats,
} from "@common/utils/achievements";
import { GIANT_FARGO_GAP, STREAK_BONUS_FROM } from "@common/utils/achievements";
import { DEFAULT_ELO } from "@common/utils/constants";
import dbConf from "@server/utils/dbConf";

/**
 * How many times the player was in the first or last game of a day, week,
 * month or year, in Finnish time and over both game types. The last game only
 * counts once the period is over, as a later game could still replace it.
 */
const getPeriodStats = async (playerId: number): Promise<PeriodStats> => {
  const [stats] = await dbConf.sequelize.query<PeriodStats>(
    `--sql
    -- Kaikki pelit luetaan vain kerran, pidemmät jaksot lasketaan päivistä
    WITH days AS (
      SELECT
        (created_at AT TIME ZONE 'Europe/Helsinki')::date AS day,
        MIN(created_at) AS first_at,
        MAX(created_at) AS last_at
      FROM games
      GROUP BY 1
    ),
    periods AS (
      SELECT
        unit,
        MIN(first_at) AS first_at,
        MAX(last_at) AS last_at,
        date_trunc(unit, day::timestamp) + ('1 ' || unit)::interval
          <= now() AT TIME ZONE 'Europe/Helsinki' AS is_over
      FROM days
      CROSS JOIN unnest(ARRAY['day', 'week', 'month', 'year']) AS unit
      GROUP BY unit, date_trunc(unit, day::timestamp)
    ),
    player_games AS (
      SELECT created_at
      FROM games
      WHERE winner_id = :playerId OR loser_id = :playerId
    ),
    firsts AS (
      SELECT unit FROM periods JOIN player_games ON created_at = first_at
    ),
    lasts AS (
      SELECT unit
      FROM periods JOIN player_games ON created_at = last_at
      WHERE is_over
    )

    SELECT
      (SELECT COUNT(*) FROM firsts WHERE unit = 'day')::int AS "firstOfDay",
      (SELECT COUNT(*) FROM firsts WHERE unit = 'week')::int AS "firstOfWeek",
      (SELECT COUNT(*) FROM firsts WHERE unit = 'month')::int AS "firstOfMonth",
      (SELECT COUNT(*) FROM firsts WHERE unit = 'year')::int AS "firstOfYear",
      (SELECT COUNT(*) FROM lasts WHERE unit = 'day')::int AS "lastOfDay",
      (SELECT COUNT(*) FROM lasts WHERE unit = 'week')::int AS "lastOfWeek",
      (SELECT COUNT(*) FROM lasts WHERE unit = 'month')::int AS "lastOfMonth",
      (SELECT COUNT(*) FROM lasts WHERE unit = 'year')::int AS "lastOfYear"
  `,
    { type: QueryTypes.SELECT, replacements: { playerId } },
  );
  if (!stats) throw new Error("Period stats query returned no rows");
  return stats;
};

/**
 * The achievement numbers that are not part of the player stats. Fargo based
 * numbers and under table wins are 8-ball only. The busiest day and the weekly
 * streak count both game types, in Finnish time.
 */
const getGameStats = async (
  playerId: number,
): Promise<Omit<ExtraAchievementStats, keyof PeriodStats>> => {
  const [stats] = await dbConf.sequelize.query<
    Omit<ExtraAchievementStats, keyof PeriodStats>
  >(
    `--sql
    WITH player_games AS (
      SELECT
        id,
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
    -- Saman putken voitoilla on takanaan yhtä monta tappiota
    eight_ball_wins AS (
      SELECT ROW_NUMBER() OVER (
        PARTITION BY losses_before ORDER BY played_at, id
      ) AS place_in_streak
      FROM (
        SELECT id, played_at, won,
          COUNT(*) FILTER (WHERE NOT won)
            OVER (ORDER BY played_at, id) AS losses_before
        FROM player_games
        WHERE game_type = '8ball'
      ) AS numbered
      WHERE won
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
      )::int AS "tournamentWins",
      (
        SELECT COUNT(*) FROM eight_ball_wins
        WHERE place_in_streak >= :streakBonusFrom
      )::int AS "streakBonusWins"
    FROM player_games
  `,
    {
      type: QueryTypes.SELECT,
      replacements: {
        playerId,
        giantGap: GIANT_FARGO_GAP,
        defaultElo: DEFAULT_ELO,
        streakBonusFrom: STREAK_BONUS_FROM,
      },
    },
  );
  if (!stats) throw new Error("Achievement stats query returned no rows");
  return stats;
};

const getExtraAchievementStats = async (
  playerId: number,
): Promise<ExtraAchievementStats> => {
  const [gameStats, periodStats] = await Promise.all([
    getGameStats(playerId),
    getPeriodStats(playerId),
  ]);
  return { ...gameStats, ...periodStats };
};

export { getExtraAchievementStats };
