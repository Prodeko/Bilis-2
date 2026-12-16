/**
 * pg needs TextEncoder, which the jsdom environment doesn't have
 * @jest-environment node
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
import type { NewPlayer } from "@common/types";
import { PlayerExistsError, createPlayer } from "@server/db/players";

const mockDataForPlayer: NewPlayer = {
  firstName: "fname",
  lastName: "lname",
  nickname: "nname",
  emoji: "🥵",
  motto: "Pessimisti ei pety",
};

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

const mockCreatePlayer = jest.fn();
const mockFindOne = jest.fn();
jest.mock("@server/models", () => ({
  PlayerModel: {
    findOne: () => mockFindOne(),
    create: jest.fn((...args) => mockCreatePlayer(...args)),
  },
}));

beforeEach(async () => {
  jest.clearAllMocks();
});
describe("create player", () => {
  test("calls PlayerModel.create with correct data", async () => {
    await createPlayer(mockDataForPlayer);
    expect(mockCreatePlayer).toHaveBeenCalledTimes(1);
    expect(mockCreatePlayer).toHaveBeenCalledWith(
      { ...mockDataForPlayer, elo: 400 },
      { transaction: TRANSACTION },
    );
  });

  test("does not create the same player twice", async () => {
    mockFindOne.mockResolvedValueOnce({ id: 1 });
    await expect(createPlayer(mockDataForPlayer)).rejects.toThrow(
      PlayerExistsError,
    );
    expect(mockCreatePlayer).not.toHaveBeenCalled();
  });

  describe("throws with bad data", () => {
    test("throws with missing firstName", async () => {
      const f = () => {
        const { firstName: _, ...mockData } = mockDataForPlayer;
        return createPlayer(mockData as any);
      };
      await expect(f).rejects.toThrow();
    });
    test("throws with missing lastName", async () => {
      const f = () => {
        const { lastName: _, ...mockData } = mockDataForPlayer;
        return createPlayer(mockData as any);
      };
      await expect(f).rejects.toThrow();
    });
    test("throws with missing nickname", async () => {
      const f = () => {
        const { nickname: _, ...mockData } = mockDataForPlayer;
        return createPlayer(mockData as any);
      };
      await expect(f).rejects.toThrow();
    });
    test("throws with missing emoji", async () => {
      const f = () => {
        const { emoji: _, ...mockData } = mockDataForPlayer;
        return createPlayer(mockData as any);
      };
      await expect(f).rejects.toThrow();
    });
    test("throws with missing motto", async () => {
      const f = () => {
        const { motto: _, ...mockData } = mockDataForPlayer;
        return createPlayer(mockData as any);
      };
      await expect(f).rejects.toThrow();
    });
  });
});
