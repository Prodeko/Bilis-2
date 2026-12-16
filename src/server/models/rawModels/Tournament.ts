import { DataTypes, Model } from "sequelize";
import dbConf from "@server/utils/dbConf";

class Tournament extends Model {
  declare id: number;
  declare name: string;
  declare status: "setup" | "active" | "complete";
}

Tournament.init({
  id: { type: DataTypes.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  status: { type: DataTypes.STRING, allowNull: false, defaultValue: "active" },
}, { sequelize: dbConf.sequelize, underscored: true, timestamps: true, modelName: "tournament" });

export default Tournament;
