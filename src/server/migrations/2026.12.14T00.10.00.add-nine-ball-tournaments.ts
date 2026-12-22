import Sequelize from "sequelize";
import type { MigrationFn } from "umzug";

export const up: MigrationFn<Sequelize.QueryInterface> = async ({ context }) => {
  await context.addColumn("games", "game_type", {
    type: Sequelize.STRING,
    allowNull: false,
    defaultValue: "8ball",
  });
  await context.addColumn("players", "nine_ball_elo", {
    type: Sequelize.DOUBLE,
    allowNull: false,
    defaultValue: 400,
  });
  await context.addColumn("players", "nine_ball_season_elo", {
    type: Sequelize.DOUBLE,
    allowNull: true,
    defaultValue: null,
  });
  await context.addColumn("players", "nine_ball_latest_season_id", {
    type: Sequelize.INTEGER,
    allowNull: true,
    defaultValue: null,
  });
  await context.createTable("tournaments", {
    id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    name: { type: Sequelize.STRING, allowNull: false },
    status: { type: Sequelize.STRING, allowNull: false, defaultValue: "active" },
    created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
  });
  await context.createTable("tournament_matches", {
    id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true, allowNull: false },
    tournament_id: { type: Sequelize.INTEGER, allowNull: false, references: { model: "tournaments", key: "id" }, onDelete: "CASCADE" },
    round: { type: Sequelize.INTEGER, allowNull: false },
    match_number: { type: Sequelize.INTEGER, allowNull: false },
    player_one_id: { type: Sequelize.INTEGER, allowNull: true, references: { model: "players", key: "id" } },
    player_two_id: { type: Sequelize.INTEGER, allowNull: true, references: { model: "players", key: "id" } },
    winner_id: { type: Sequelize.INTEGER, allowNull: true, references: { model: "players", key: "id" } },
    created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
  });
};

export const down: MigrationFn<Sequelize.QueryInterface> = async ({ context }) => {
  await context.dropTable("tournament_matches");
  await context.dropTable("tournaments");
  await context.removeColumn("players", "nine_ball_latest_season_id");
  await context.removeColumn("players", "nine_ball_season_elo");
  await context.removeColumn("players", "nine_ball_elo");
  await context.removeColumn("games", "game_type");
};
