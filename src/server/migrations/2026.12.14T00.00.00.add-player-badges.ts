import Sequelize from "sequelize";
import type { MigrationFn } from "umzug";

export const up: MigrationFn<Sequelize.QueryInterface> = async ({
  context: queryInterface,
}) => {
  await queryInterface.addColumn("players", "featured_badge_id", {
    type: Sequelize.STRING,
    allowNull: true,
    defaultValue: null,
  });

  await queryInterface.createTable("player_badges", {
    id: {
      type: Sequelize.INTEGER,
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
    },
    player_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
      references: { model: "players", key: "id" },
      onDelete: "CASCADE",
    },
    badge_id: {
      type: Sequelize.STRING,
      allowNull: false,
    },
    created_at: {
      type: Sequelize.DATE,
      allowNull: false,
      defaultValue: Sequelize.NOW,
    },
  });

  await queryInterface.addConstraint("player_badges", {
    fields: ["player_id", "badge_id"],
    type: "unique",
    name: "player_badges_player_id_badge_id_unique",
  });
};

export const down: MigrationFn<Sequelize.QueryInterface> = async ({
  context: queryInterface,
}) => {
  await queryInterface.dropTable("player_badges");
  await queryInterface.removeColumn("players", "featured_badge_id");
};
