import { BadgeBall } from "@ui/BadgeBall";
import { Tooltip } from "@ui/Tooltip";

import type { BadgeRarity, PlayerBadge } from "@common/utils/achievements";

const rarityText: Record<BadgeRarity, string> = {
  Bronze: "text-orange-300",
  Silver: "text-slate-300",
  Gold: "text-yellow-300",
  Legendary: "text-violet-300",
};

const RING_RADIUS = 46;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

export const BadgeItem = ({ badge }: { badge: PlayerBadge }) => {
  const { name, description, icon, rarity, unlocked, progress, target } = badge;
  const tooltipId = `badge-${badge.id}`;
  const showProgress = !unlocked && target > 1;

  return (
    <li
      aria-describedby={tooltipId}
      className="group relative flex flex-col items-center rounded-xl text-center outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      // biome-ignore lint/a11y/noNoninteractiveTabindex: tooltip opens on focus
      tabIndex={0}
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {showProgress && (
          <svg
            aria-hidden="true"
            className="absolute inset-0 -rotate-90"
            viewBox="0 0 100 100"
          >
            <circle
              className="stroke-neutral-700"
              cx="50"
              cy="50"
              fill="none"
              r={RING_RADIUS}
              strokeWidth="4"
            />
            {progress > 0 && (
              <circle
                className="stroke-sky-400"
                cx="50"
                cy="50"
                fill="none"
                r={RING_RADIUS}
                strokeDasharray={`${(progress / target) * RING_LENGTH} ${RING_LENGTH}`}
                strokeLinecap="round"
                strokeWidth="4"
              />
            )}
          </svg>
        )}
        <BadgeBall icon={icon} locked={!unlocked} rarity={rarity} />
      </div>
      <h4
        className={`mt-2 font-bold leading-tight ${unlocked ? "text-neutral-50" : "text-neutral-400"}`}
      >
        {name}
      </h4>
      <Tooltip id={tooltipId}>
        <p className={`font-bold ${rarityText[rarity]}`}>{rarity}</p>
        <p className="mt-1">{description}</p>
        {showProgress && (
          <p className="mt-1 font-semibold tabular-nums text-sky-300">
            {progress} / {target}
          </p>
        )}
      </Tooltip>
    </li>
  );
};
