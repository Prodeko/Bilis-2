import Image from "next/image";
import type { ComponentProps } from "react";

import { HeaderTitle } from "@ui/Header/HeaderTitle";
import { SeasonSwitch } from "@ui/SeasonSwitch";

import RandomPlayer from "@components/Homepage/RandomPlayer";
import billiardPic from "@public/images/billiard-balls.jpg";
import { getRandomPlayer } from "@server/db/players";
import { getCurrentSeason } from "@server/db/seasons";

type HeaderProps = ComponentProps<"header">;

type Props = HeaderProps & {
  title?: string;
};

export const MainHeader = async ({ title = "Biliskilke", ...props }: Props) => {
  const randomPlayer = await getRandomPlayer().then((player) =>
    player?.toJSON(),
  );
  const currentSeason = await getCurrentSeason();
  const seasonLabel = currentSeason
    ? `${currentSeason.name ? `${currentSeason.name}, ` : ""}päättyy ${currentSeason.end.toLocaleDateString("fi-FI", { timeZone: "Europe/Helsinki" })}`
    : null;
  return (
    <header
      {...props}
      className="relative grid h-44 grid-cols-6 items-center [@media(min-height:900px)]:h-72"
    >
      <Image
        src={billiardPic}
        alt="Billiard Table"
        style={{ objectFit: "cover" }}
        fill
        priority
      />
      <div className="relative col-span-full grid h-44 w-full grid-cols-3 items-center justify-between gap-6 bg-gradient-to-tr from-neutral-900 to-neutral-800 px-12 opacity-80  [@media(min-height:900px)]:h-72">
        <div>
          <HeaderTitle title={title} />
          <div className="pl-6">
            <SeasonSwitch seasonLabel={seasonLabel} />
          </div>
        </div>
        <RandomPlayer randomPlayer={randomPlayer} />
      </div>
    </header>
  );
};
