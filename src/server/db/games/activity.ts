import { QueryTypes } from "sequelize";

import type { Player } from "@common/types";
import { PlayerModel } from "@server/models";
import dbConf from "@server/utils/dbConf";

export interface Riser {
  player: Player;
  change: number;
}

/** Players whose 8-ball Fargo has risen the most during the last 7 days. */
const getWeeklyRisers = async (limit = 5): Promise<Riser[]> => {
  const rows = await dbConf.sequelize.query<{ id: number; change: number }>(
    `--sql
    WITH changes AS (
      SELECT winner_id AS player_id, winner_elo_after - winner_elo_before AS change
      FROM games
      WHERE game_type = '8ball' AND created_at >= now() - interval '7 days'
      UNION ALL
      SELECT loser_id AS player_id, loser_elo_after - loser_elo_before AS change
      FROM games
      WHERE game_type = '8ball' AND created_at >= now() - interval '7 days'
    )

    SELECT player_id AS id, SUM(change) AS change
    FROM changes
    GROUP BY player_id
    HAVING SUM(change) > 0
    ORDER BY change DESC, id
    LIMIT :limit
  `,
    { type: QueryTypes.SELECT, replacements: { limit } },
  );

  const players = await PlayerModel.findAll({
    where: { id: rows.map((row) => row.id) },
  });
  const playersById = new Map(players.map((p) => [p.id, p.toJSON() as Player]));

  return rows.flatMap(({ id, change }) => {
    const player = playersById.get(id);
    return player ? [{ player, change }] : [];
  });
};

export const HOURS_PER_SLOT = 2;
const SLOTS_PER_DAY = 24 / HOURS_PER_SLOT;

/**
 * Games per weekday (Monday first) and two-hour slot during the last 90 days,
 * in Finnish time. Both game types count, since they share the table.
 */
const getTableActivity = async (): Promise<number[][]> => {
  const rows = await dbConf.sequelize.query<{
    weekday: number;
    slot: number;
    games: number;
  }>(
    `--sql
    WITH local_games AS (
      SELECT created_at AT TIME ZONE 'Europe/Helsinki' AS played_at
      FROM games
      WHERE created_at >= now() - interval '90 days'
    )

    SELECT
      (EXTRACT(ISODOW FROM played_at) - 1)::int AS weekday,
      FLOOR(EXTRACT(HOUR FROM played_at) / :hoursPerSlot)::int AS slot,
      COUNT(*)::int AS games
    FROM local_games
    GROUP BY 1, 2
  `,
    {
      type: QueryTypes.SELECT,
      replacements: { hoursPerSlot: HOURS_PER_SLOT },
    },
  );

  const activity = Array.from({ length: 7 }, () =>
    Array<number>(SLOTS_PER_DAY).fill(0),
  );
  for (const { weekday, slot, games } of rows) {
    const day = activity[weekday];
    if (day) day[slot] = games;
  }
  return activity;
};

export { getWeeklyRisers, getTableActivity };
