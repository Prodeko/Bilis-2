import { QueryTypes } from "sequelize";

import dbConf from "@server/utils/dbConf";

export const getPlayersWithStats = async () => {
  const response = (await dbConf.sequelize.query(
    `--sql
    -- Pelit lasketaan ennen liitosta, jotta OR-ehto ei pakota käymään läpi kaikkia pareja
    WITH player_games AS (
      SELECT player_id, SUM(games) AS games, SUM(wins) AS wins
      FROM (
        SELECT winner_id AS player_id, COUNT(*) AS games, COUNT(*) AS wins
        FROM games WHERE game_type = '8ball' GROUP BY winner_id
        UNION ALL
        SELECT loser_id, COUNT(*), 0
        FROM games WHERE game_type = '8ball' GROUP BY loser_id
      ) AS sides
      GROUP BY player_id
    )

    SELECT
      players.id,
      first_name,
      last_name,
      elo,
      emoji,
      COALESCE(games, 0)::real as game_count,
      COALESCE(wins, 0)::real as win_count,
      COALESCE(wins * 100.0 / games, 0)::real as win_percentage
    FROM players
    LEFT JOIN player_games ON players.id = player_games.player_id
    ORDER BY elo DESC
  `,
    { type: QueryTypes.SELECT },
  )) as [
    {
      id: number;
      first_name: string;
      last_name: string;
      elo: number;
      emoji: string;
      game_count: number;
      win_count: number;
      win_percentage: number;
    },
  ];
  return response;
};
