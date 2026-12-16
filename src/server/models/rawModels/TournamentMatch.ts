import { DataTypes, Model } from "sequelize";
import dbConf from "@server/utils/dbConf";

class TournamentMatch extends Model {
  declare id: number;
  declare tournamentId: number;
  declare round: number;
  declare matchNumber: number;
  declare playerOneId: number | null;
  declare playerTwoId: number | null;
  declare winnerId: number | null;
  declare updatedAt: Date;
}

TournamentMatch.init({
  id: { type: DataTypes.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },
  tournamentId: { type: DataTypes.INTEGER, allowNull: false },
  round: { type: DataTypes.INTEGER, allowNull: false },
  matchNumber: { type: DataTypes.INTEGER, allowNull: false },
  playerOneId: { type: DataTypes.INTEGER, allowNull: true },
  playerTwoId: { type: DataTypes.INTEGER, allowNull: true },
  winnerId: { type: DataTypes.INTEGER, allowNull: true },
}, { sequelize: dbConf.sequelize, underscored: true, timestamps: true, modelName: "tournament_match" });

export default TournamentMatch;
