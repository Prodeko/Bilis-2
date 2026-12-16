import { DataTypes, Model } from "sequelize";

import dbConf from "@server/utils/dbConf";

class PlayerBadge extends Model {
  declare id: number;

  declare playerId: number;

  declare badgeId: string;

  declare createdAt: Date;
}

PlayerBadge.init(
  {
    id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
    },
    playerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "players", key: "id" },
      onDelete: "CASCADE",
    },
    badgeId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  },
  {
    sequelize: dbConf.sequelize,
    underscored: true,
    timestamps: true,
    updatedAt: false,
    modelName: "playerBadge",
    tableName: "player_badges",
    indexes: [
      {
        unique: true,
        fields: ["player_id", "badge_id"],
        name: "player_badges_player_id_badge_id_unique",
      },
    ],
  },
);

export default PlayerBadge;
