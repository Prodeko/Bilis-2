import _Game from "./rawModels/Game";
import PlayerBadge from "./rawModels/PlayerBadge";
import Player from "./rawModels/Player";
import Season from "./rawModels/Season";
import Tournament from "./rawModels/Tournament";
import TournamentMatch from "./rawModels/TournamentMatch";

class Game extends _Game {
  declare winner?: Player;

  declare loser?: Player;

  declare season?: Season;

  declare winnerId: number;

  declare loserId: number;
}

// Define winnerId foreign key Game -> Player
Player.hasMany(Game, {
  as: "wonGames",
  foreignKey: "winnerId",
});

// Define loserId foreign key Game -> Player
Player.hasMany(Game, {
  as: "lostGames",
  foreignKey: "loserId",
});

// Define seasonid foreign key Season -> Games
Season.hasMany(Game, {
  as: "games",
  foreignKey: "seasonId",
});

// Define seasonid foreign key Season -> Player
Season.hasMany(Player, {
  as: "players",
  foreignKey: "latestSeasonId",
});

// Define winnerId foreign key Game -> Player
Game.belongsTo(Player, {
  foreignKey: "winnerId",
  as: "winner",
});

// Define loserId foreign key Game -> Player
Game.belongsTo(Player, {
  foreignKey: "loserId",
  as: "loser",
});

// Define loserId foreign key Season -> Player
Player.belongsTo(Season, {
  foreignKey: "latestSeasonId",
  as: "Season",
});

// Define seasonId foreign key Game -> Player
Game.belongsTo(Season, {
  foreignKey: "seasonId",
  as: "season",
});

Tournament.hasMany(TournamentMatch, { as: "matches", foreignKey: "tournamentId" });
TournamentMatch.belongsTo(Tournament, { foreignKey: "tournamentId", as: "tournament" });
TournamentMatch.belongsTo(Player, { foreignKey: "playerOneId", as: "playerOne" });
TournamentMatch.belongsTo(Player, { foreignKey: "playerTwoId", as: "playerTwo" });
TournamentMatch.belongsTo(Player, { foreignKey: "winnerId", as: "winner" });

export {
  Player as PlayerModel,
  Game as GameModel,
  Season as SeasonModel,
  PlayerBadge as PlayerBadgeModel,
  Tournament as TournamentModel,
  TournamentMatch as TournamentMatchModel,
};
