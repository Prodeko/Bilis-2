import { Op, Sequelize, type Transaction } from "sequelize";

import type { NewSeason } from "@common/types";
import { SeasonModel } from "@server/models";

import { withLock } from "../lock";

/** The season would share at least one day with another season. */
export class SeasonOverlapError extends Error {}

// Myös rajapäivät kuuluvat kauteen, joten sama päivä ei voi olla kahdessa
const checkOverlap = async (
  { start, end }: NewSeason,
  transaction: Transaction,
  ownId?: number,
) => {
  const overlapping = await SeasonModel.findOne({
    where: {
      start: { [Op.lte]: end },
      end: { [Op.gte]: start },
      ...(ownId === undefined ? {} : { id: { [Op.ne]: ownId } }),
    },
    transaction,
  });
  if (overlapping)
    throw new SeasonOverlapError("Season overlaps with existing season");
};

const createSeason = (season: NewSeason): Promise<SeasonModel> =>
  withLock("seasons", async (transaction) => {
    await checkOverlap(season, transaction);
    return SeasonModel.create(season, { transaction });
  });

const getCurrentSeason = async (
  transaction?: Transaction,
): Promise<SeasonModel | null> => {
  const currentSeason = await SeasonModel.findOne({
    where: {
      [Op.and]: [
        Sequelize.literal('"start" <= current_date'),
        Sequelize.literal('"end" >= current_date'),
      ],
    },
    transaction,
  });

  return currentSeason;
};

const deleteSeason = async (id: number): Promise<number> => {
  const deletedSeason = await SeasonModel.destroy({
    where: {
      id,
    },
  });

  return deletedSeason;
};

const updateSeason = (id: number, data: NewSeason): Promise<number> =>
  withLock("seasons", async (transaction) => {
    await checkOverlap(data, transaction, id);
    const [updatedCount] = await SeasonModel.update(data, {
      where: { id },
      transaction,
    });
    return updatedCount;
  });

const getSeasons = async (): Promise<SeasonModel[]> => {
  const seasons = await SeasonModel.findAll({
    order: [["start", "ASC"]],
  });

  if (!seasons) throw new Error("No seasons found");

  return seasons.map((e) => e.toJSON());
};

export {
  createSeason,
  getCurrentSeason,
  deleteSeason,
  updateSeason,
  getSeasons,
};
