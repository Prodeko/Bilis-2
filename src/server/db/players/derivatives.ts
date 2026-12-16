import type { Player } from "@common/types";
import { getPlayers } from ".";

export const getFormattedPlayers = async (
  amount?: number,
  seasonal?: boolean,
  gameType: "8ball" | "9ball" = "8ball",
): Promise<Player[]> => {
  const players = await getPlayers(amount, seasonal, gameType);
  return players.map((player) => ({
    ...player.toJSON(),
    elo: gameType === "9ball"
      ? seasonal ? player.nineBallSeasonElo : player.nineBallElo
      : seasonal ? player.seasonElo : player.elo,
    ...(gameType === "9ball" ? {
      seasonElo: player.nineBallSeasonElo,
      latestSeasonId: player.nineBallLatestSeasonId,
    } : {}),
  }));
};
