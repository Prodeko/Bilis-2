import { Tooltip } from "@ui/Tooltip";

import { HOURS_PER_SLOT, getTableActivity } from "@server/db/games/activity";

const WEEKDAYS = [
  { short: "ma", long: "Maanantai" },
  { short: "ti", long: "Tiistai" },
  { short: "ke", long: "Keskiviikko" },
  { short: "to", long: "Torstai" },
  { short: "pe", long: "Perjantai" },
  { short: "la", long: "Lauantai" },
  { short: "su", long: "Sunnuntai" },
];

// Yksi sävy: tummalla pohjalla kirkkaampi tarkoittaa enemmän pelejä
const STEPS = [
  "bg-neutral-700",
  "bg-sky-900",
  "bg-sky-700",
  "bg-sky-500",
  "bg-sky-300",
];

const getStep = (games: number, max: number) =>
  games === 0 ? 0 : Math.ceil((games / max) * (STEPS.length - 1));

const formatSlot = (slot: number) =>
  `${slot * HOURS_PER_SLOT}–${(slot + 1) * HOURS_PER_SLOT}`;

export const TableActivity = async () => {
  const activity = await getTableActivity();
  const max = Math.max(...activity.flat());

  return (
    <section className="flex h-full flex-col p-8 text-neutral-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-bold">Milloin pöydällä pelataan</h2>
        {max > 0 && (
          <div
            aria-hidden="true"
            className="flex items-center gap-2 text-neutral-300"
          >
            Hiljaista
            <span className="flex gap-0.5">
              {STEPS.map((step) => (
                <span className={`h-4 w-4 rounded-sm ${step}`} key={step} />
              ))}
            </span>
            Vilkasta
          </div>
        )}
      </div>
      {max > 0 ? (
        <table className="mt-5 w-full grow table-fixed border-separate border-spacing-0.5">
          <caption className="sr-only">
            Pelit viikonpäivän ja kellonajan mukaan viimeisten 90 päivän ajalta
          </caption>
          <thead>
            <tr>
              <td className="w-10" />
              {activity[0]?.map((_, slot) => (
                <th
                  className="pb-1 text-left text-sm font-normal tabular-nums text-neutral-300"
                  // biome-ignore lint/suspicious/noArrayIndexKey: slots are fixed
                  key={slot}
                  scope="col"
                >
                  <span className="sr-only">kello {formatSlot(slot)}</span>
                  <span aria-hidden="true">
                    {slot % 2 === 0 ? slot * HOURS_PER_SLOT : ""}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {WEEKDAYS.map(({ short, long }, weekday) => (
              <tr key={short}>
                <th
                  className="text-left text-base font-normal text-neutral-300"
                  scope="row"
                >
                  {short}
                </th>
                {activity[weekday]?.map((games, slot) => (
                  <td
                    className={`group relative h-8 rounded-sm hover:ring-2 hover:ring-neutral-50 ${STEPS[getStep(games, max)]}`}
                    // biome-ignore lint/suspicious/noArrayIndexKey: slots are fixed
                    key={slot}
                  >
                    <span className="sr-only">{games}</span>
                    <Tooltip
                      hidden
                      id={`activity-${weekday}-${slot}`}
                      side="top"
                    >
                      <p className="font-bold text-neutral-50">
                        {games} {games === 1 ? "peli" : "peliä"}
                      </p>
                      <p>
                        {long} klo {formatSlot(slot)}
                      </p>
                    </Tooltip>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-4 text-xl text-neutral-300">
          Viimeisten 90 päivän ajalta ei ole pelejä.
        </p>
      )}
    </section>
  );
};
