/* eslint-disable @typescript-eslint/no-explicit-any */
import { NotLatestGameError, removeLatestGame } from "@server/db/games";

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

const TRANSACTION = "transaction";
jest.mock("@server/utils/dbConf", () => ({
  __esModule: true,
  default: {
    sequelize: {
      query: jest.fn(),
      transaction: (change: any) => change("transaction"),
    },
  },
}));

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
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      transaction: TRANSACTION,
    });
  });

  test("calls GameModel.destroy with correct id", async () => {
    await removeLatestGame();

    expect(mockDestroy).toHaveBeenCalledWith({
      where: {
        id: LATEST_GAME.id,
      },
      transaction: TRANSACTION,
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
      TRANSACTION,
    );
    expect(mockUpdatePlayerById).toHaveBeenCalledWith(
      LATEST_GAME.loserId,
      expect.objectContaining({
        elo: LATEST_GAME.loserEloBefore,
      }),
      TRANSACTION,
    );
  });

  test("does nothing when the expected game is no longer the latest", async () => {
    await expect(removeLatestGame("8ball", LATEST_GAME.id - 1)).rejects.toThrow(
      NotLatestGameError,
    );
    expect(mockDestroy).not.toHaveBeenCalled();
    expect(mockUpdatePlayerById).not.toHaveBeenCalled();
  });

  test("takes season data from each player's newest remaining game", async () => {
    // Voittaja hävisi edellisen kausipelinsä, häviäjällä ei ole muita pelejä
    mockFindOne
      .mockReturnValueOnce(LATEST_GAME)
      .mockReturnValueOnce({
        winnerId: 9,
        loserId: LATEST_GAME.winnerId,
        seasonId: 5,
        winnerSeasonEloAfter: 430,
        loserSeasonEloAfter: 380,
      } as any)
      .mockReturnValueOnce(null as any);

    await removeLatestGame();

    expect(mockUpdatePlayerById).toHaveBeenCalledWith(
      LATEST_GAME.winnerId,
      expect.objectContaining({ latestSeasonId: 5, seasonElo: 380 }),
      TRANSACTION,
    );
    expect(mockUpdatePlayerById).toHaveBeenCalledWith(
      LATEST_GAME.loserId,
      expect.objectContaining({ latestSeasonId: null, seasonElo: null }),
      TRANSACTION,
    );
  });

  test("looks up the latest 9-ball game when asked to", async () => {
    await removeLatestGame("9ball");

    expect(mockFindOne).toHaveBeenNthCalledWith(1, {
      where: { gameType: "9ball" },
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      transaction: TRANSACTION,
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
        TRANSACTION,
      );
      expect(mockUpdatePlayerById).not.toHaveBeenCalledWith(
        id,
        expect.objectContaining({ elo: expect.anything() }),
        TRANSACTION,
      );
    }
  });
});
