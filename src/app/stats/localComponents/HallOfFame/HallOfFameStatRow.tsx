import Link from "next/link";
import type { IconType } from "react-icons";

import type { HofPlayer } from "@common/types";
import { formatFullName } from "@common/utils/helperFunctions";

interface Props {
  statName: string;
  Icon: IconType;
  hofPlayer?: HofPlayer;
}

export const HallOfFameStatRow = ({ statName, hofPlayer, Icon }: Props) => {
  return (
    <div className="flex w-full flex-1 items-center justify-between gap-6 py-2">
      <div className="flex w-full min-w-0 items-center gap-4">
        <Icon className="shrink-0 text-primary-100" size={32} />
        <div className="flex w-full min-w-0 shrink flex-col items-start">
          <Link
            href={`/player/${hofPlayer.id}`}
            className="max-w-full truncate text-xl font-medium text-neutral-50 underline-offset-4 hover:underline"
          >
            {formatFullName(hofPlayer, false, false)}
          </Link>
          <span className="w-full truncate text-base text-neutral-400">
            {statName}
          </span>
        </div>
      </div>
      <span className="text-2xl font-semibold tabular-nums text-primary-100">
        {hofPlayer.hofStat}
      </span>
    </div>
  );
};
