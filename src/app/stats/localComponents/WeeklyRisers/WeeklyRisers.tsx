import Link from "next/link";

import { PlayerName } from "@ui/PlayerName";

import { getWeeklyRisers } from "@server/db/games/activity";

const formatChange = (change: number) =>
  `+${change.toLocaleString("fi-FI", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;

export const WeeklyRisers = async () => {
  const risers = await getWeeklyRisers();

  return (
    <section className="p-6 text-neutral-100">
      <h2 className="text-2xl font-bold">Viikon nousijat</h2>
      {risers.length > 0 ? (
        <ol className="mt-2 flex flex-col">
          {risers.map(({ player, change }, index) => (
            <li key={player.id}>
              <Link
                data-animate="hover"
                className="group/name -mx-3 flex items-center justify-between gap-6 rounded-xl px-3 py-1.5 text-xl outline-none hover:bg-neutral-700 focus-visible:ring-2 focus-visible:ring-sky-400"
                href={`/player/${player.id}`}
              >
                <span className="truncate">
                  <PlayerName
                    animate={index < 3 ? "always" : "hover"}
                    player={player}
                  />
                </span>
                <span className="font-semibold tabular-nums">
                  {formatChange(change)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-lg text-neutral-300">
          Viikkoon ei ole pelattu. Pelaa, niin nouset listalle.
        </p>
      )}
    </section>
  );
};
