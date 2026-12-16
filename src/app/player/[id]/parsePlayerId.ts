import { notFound } from "next/navigation";

import { getPlayerById } from "@server/db/players";

// Suurin luku, jonka tietokannan id voi olla
const MAX_ID = 2 ** 31 - 1;

/** The id from the address. Shows the 404 page if there is no such player. */
export const parsePlayerId = async (param: string): Promise<number> => {
  const id = Number(param);
  const isValid = Number.isInteger(id) && id > 0 && id <= MAX_ID;
  if (!isValid || !(await getPlayerById(id))) notFound();
  return id;
};
