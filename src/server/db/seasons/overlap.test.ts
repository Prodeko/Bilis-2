import { Op } from "sequelize";

import { newSeason } from "@common/types";

import { SeasonOverlapError, createSeason, updateSeason } from ".";

interface Row {
  id: number;
  start: Date;
  end: Date;
}

const day = (value: string) => new Date(`${value}T00:00:00Z`);

const mockRows: Row[] = [
  { id: 1, start: day("2026-03-01"), end: day("2026-03-31") },
  { id: 2, start: day("2026-05-01"), end: day("2026-05-31") },
];

jest.mock("@server/utils/dbConf", () => ({
  __esModule: true,
  default: {
    sequelize: {
      query: jest.fn(),
      transaction: (change: (transaction: string) => unknown) =>
        change("transaction"),
    },
  },
}));

jest.mock("@server/models", () => ({
  SeasonModel: {
    findOne: ({
      where,
    }: {
      where: {
        start: { [Op.lte]: Date };
        end: { [Op.gte]: Date };
        id?: { [Op.ne]: number };
      };
    }) =>
      Promise.resolve(
        mockRows.find(
          ({ id, start, end }) =>
            start <= where.start[Op.lte] &&
            end >= where.end[Op.gte] &&
            id !== where.id?.[Op.ne],
        ) ?? null,
      ),
    create: (season: unknown) => Promise.resolve(season),
    update: () => Promise.resolve([1]),
  },
}));

const season = (start: string, end: string) => ({
  start: day(start),
  end: day(end),
});

describe("season overlap", () => {
  test.each([
    ["covers a whole season", "2026-02-01", "2026-04-15"],
    ["is inside a season", "2026-03-10", "2026-03-20"],
    ["starts during a season", "2026-03-20", "2026-04-15"],
    ["ends during a season", "2026-02-01", "2026-03-10"],
    ["starts on the last day of a season", "2026-03-31", "2026-04-15"],
    ["ends on the first day of a season", "2026-02-01", "2026-03-01"],
  ])("rejects a season that %s", async (_name, start, end) => {
    await expect(createSeason(season(start, end))).rejects.toThrow(
      SeasonOverlapError,
    );
  });

  test("accepts a season between two others", async () => {
    await expect(
      createSeason(season("2026-04-01", "2026-04-30")),
    ).resolves.toBeDefined();
  });

  test("a season can be moved within its own dates", async () => {
    await expect(
      updateSeason(1, season("2026-03-05", "2026-04-10")),
    ).resolves.toBe(1);
  });

  test("a season cannot be extended over another one", async () => {
    await expect(
      updateSeason(1, season("2026-03-01", "2026-06-30")),
    ).rejects.toThrow(SeasonOverlapError);
  });

  test("a season cannot end before it starts", () => {
    const dates = { start: "2026-04-30", end: "2026-04-01" };
    expect(newSeason.safeParse(dates).success).toBe(false);
    expect(
      newSeason.safeParse({ start: dates.end, end: dates.end }).success,
    ).toBe(true);
  });
});
