/* eslint-disable @typescript-eslint/no-explicit-any */
import { removeLatestGame } from "@server/db/games";

const LATEST_GAME = {
  id: 1230,
  winnerId: 1,
  winnerEloBefore: 123,
  loserId: 2,
  loserEloBefore: 420,
};

const mockFindOne = jest.fn((..._a: any) => LATEST_GAME);

const mockDestroy = jest.fn();
const mockUpdatePlayerById = jest.fn();

jest.mock("@server/models", () => ({
  GameModel: {
    findOne: (...a: any) => mockFindOne(...a),
    destroy: (...a: any) => mockDestroy(...a),
  },
}));

jest.mock("@server/db/players", () => ({
  updatePlayerById: (...a: any) => mockUpdatePlayerById(...a),
}));

beforeEach(async () => {
  jest.clearAllMocks();
});

describe("remove latest game", () => {
  test("looks up the latest 8-ball game by default", async () => {
    await removeLatestGame();

    expect(mockFindOne).toHaveBeenNthCalledWith(1, {
      where: { gameType: "8ball" },
      order: [["createdAt", "DESC"]],
    });
  });

  test("calls GameModel.destroy with correct id", async () => {
    await removeLatestGame();

    expect(mockDestroy).toHaveBeenCalledWith({
      where: {
        id: LATEST_GAME.id,
      },
    });
  });

  test("resets player elos to previous ones", async () => {
    await removeLatestGame();

    expect(mockUpdatePlayerById).toHaveBeenCalledTimes(2);
    expect(mockUpdatePlayerById).toHaveBeenCalledWith(
      LATEST_GAME.winnerId,
      expect.objectContaining({
        elo: LATEST_GAME.winnerEloBefore,
      }),
    );
    expect(mockUpdatePlayerById).toHaveBeenCalledWith(
      LATEST_GAME.loserId,
      expect.objectContaining({
        elo: LATEST_GAME.loserEloBefore,
      }),
    );
  });

  test("looks up the latest 9-ball game when asked to", async () => {
    await removeLatestGame("9ball");

    expect(mockFindOne).toHaveBeenNthCalledWith(1, {
      where: { gameType: "9ball" },
      order: [["createdAt", "DESC"]],
    });
  });

  test("resets only the 9-ball elos when a 9-ball game is removed", async () => {
    mockFindOne.mockReturnValueOnce({
      ...LATEST_GAME,
      gameType: "9ball",
    } as typeof LATEST_GAME);

    await removeLatestGame("9ball");

    expect(mockUpdatePlayerById).toHaveBeenCalledTimes(2);
    for (const [id, elo] of [
      [LATEST_GAME.winnerId, LATEST_GAME.winnerEloBefore],
      [LATEST_GAME.loserId, LATEST_GAME.loserEloBefore],
    ]) {
      expect(mockUpdatePlayerById).toHaveBeenCalledWith(
        id,
        expect.objectContaining({ nineBallElo: elo }),
      );
      expect(mockUpdatePlayerById).not.toHaveBeenCalledWith(
        id,
        expect.objectContaining({ elo: expect.anything() }),
      );
    }
  });
});
