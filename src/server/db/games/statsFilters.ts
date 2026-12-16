import { Op, Sequelize } from "sequelize";

import { GameModel } from "@server/models";

// Pelin aika Suomen ajassa taulukon muodossa. Taulun nimi kyselyssä on
// luokan nimi, jonka tuotantobuild lyhentää, joten sitä ei voi kirjoittaa tähän.
const formatTime = (format: string) =>
  Sequelize.fn(
    "to_char",
    Sequelize.fn(
      "timezone",
      "Europe/Helsinki",
      Sequelize.col(`${GameModel.name}.created_at`),
    ),
    format,
  );

// Käyttäjän kirjoittamat %, _ ja \ ovat tavallisia merkkejä
const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");

/**
 * Finds the winner or loser by any part of the name or nickname. Every word
 * has to match, so full names work in either order.
 */
export const matchPlayerName = (role: "winner" | "loser", search: string) =>
  search
    .replace(/"/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      Sequelize.where(
        Sequelize.fn(
          "concat_ws",
          " ",
          Sequelize.col(`${role}.first_name`),
          Sequelize.col(`${role}.nickname`),
          Sequelize.col(`${role}.last_name`),
        ),
        { [Op.iLike]: `%${escapeLike(word)}%` },
      ),
    );

/**
 * Finds games by the time as the table shows it, in Finnish time. A day
 * (16.12.2025), a day of any year (16.12.), a month (12.2025), a year (2025)
 * and a full time (16.12.2025 klo 13.05) all work.
 */
export const matchGameTime = (search: string) => {
  const [date = "", ...time] = search.trim().split(/\s+/);
  // 09.03.2025 on taulukossa 9.3.2025
  const shownDate = date.replace(/(^|\.)0+(?=\d)/g, "$1");
  const text = escapeLike([shownDate, ...time].join(" "));
  return {
    [Op.or]: [
      Sequelize.where(formatTime('FMDD.FMMM.YYYY "klo" FMHH24.MI'), {
        [Op.iLike]: `${text}%`,
      }),
      // Kuukausi tai vuosi ilman päivää
      Sequelize.where(formatTime("FMDD.FMMM.YYYY"), {
        [Op.iLike]: `%.${text}`,
      }),
    ],
  };
};
