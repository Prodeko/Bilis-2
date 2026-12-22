import Sequelize from "sequelize";
import type { MigrationFn } from "umzug";

export const up: MigrationFn<Sequelize.QueryInterface> = async ({
  context: queryInterface,
}) => {
  await queryInterface.addColumn("players", "emoji_frame_id", {
    type: Sequelize.STRING,
    allowNull: true,
    defaultValue: null,
  });
};

export const down: MigrationFn<Sequelize.QueryInterface> = async ({
  context: queryInterface,
}) => {
  await queryInterface.removeColumn("players", "emoji_frame_id");
};
