import Sequelize from "sequelize";
import type { MigrationFn } from "umzug";

const COLUMNS = ["nickname_style_id", "animated_emoji_id", "background_id"];

export const up: MigrationFn<Sequelize.QueryInterface> = async ({
  context: queryInterface,
}) => {
  for (const column of COLUMNS) {
    await queryInterface.addColumn("players", column, {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null,
    });
  }
};

export const down: MigrationFn<Sequelize.QueryInterface> = async ({
  context: queryInterface,
}) => {
  for (const column of COLUMNS) {
    await queryInterface.removeColumn("players", column);
  }
};
