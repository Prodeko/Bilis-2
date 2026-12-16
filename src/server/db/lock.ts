import type { Transaction } from "sequelize";

import dbConf from "@server/utils/dbConf";

// Vapaasti valitut tunnisteet Postgresin lukoille
const LOCK_KEYS = { ratings: 1501, newPlayer: 1502, seasons: 1503 };

/**
 * Runs the change in a transaction, one at a time. Without this two requests
 * could read the same old Fargo and the later one would overwrite the other.
 * Every query in the change has to be given the transaction.
 */
export const withLock = <T>(
  key: keyof typeof LOCK_KEYS,
  change: (transaction: Transaction) => Promise<T>,
  outerTransaction?: Transaction,
): Promise<T> => {
  const run = async (transaction: Transaction) => {
    // Vapautuu itsestään, kun transaktio päättyy
    await dbConf.sequelize.query("SELECT pg_advisory_xact_lock(:key)", {
      replacements: { key: LOCK_KEYS[key] },
      transaction,
    });
    return change(transaction);
  };
  return outerTransaction
    ? run(outerTransaction)
    : dbConf.sequelize.transaction(run);
};
